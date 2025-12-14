import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { MessageStatus, MessageType, MessageLogStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { CreateMessageDto, QueryMessagesDto } from './dto';

const MAX_RETRIES = 3;

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private prisma: PrismaService,
    private whatsappService: WhatsappService,
  ) {}

  async create(createMessageDto: CreateMessageDto, userId: number) {
    if (createMessageDto.type === MessageType.INDIVIDUAL) {
      if (!createMessageDto.contactId) {
        throw new BadRequestException(
          'contactId é obrigatório para envio individual',
        );
      }

      const contact = await this.prisma.contact.findUnique({
        where: { id: createMessageDto.contactId },
      });

      if (!contact) {
        throw new NotFoundException('Contato não encontrado');
      }
    }

    if (createMessageDto.type === MessageType.GROUP) {
      if (!createMessageDto.listId) {
        throw new BadRequestException(
          'listId é obrigatório para envio em grupo',
        );
      }

      const list = await this.prisma.list.findUnique({
        where: { id: createMessageDto.listId },
        include: { listContacts: true },
      });

      if (!list) {
        throw new NotFoundException('Lista não encontrada');
      }

      if (list.listContacts.length === 0) {
        throw new BadRequestException('A lista não possui contatos');
      }
    }

    if (createMessageDto.templateId) {
      const template = await this.prisma.template.findUnique({
        where: { id: createMessageDto.templateId },
      });

      if (!template) {
        throw new NotFoundException('Template não encontrado');
      }

      if (!template.active) {
        throw new BadRequestException('Template não está ativo');
      }
    }

    const status = createMessageDto.scheduledAt
      ? MessageStatus.SCHEDULED
      : MessageStatus.PENDING;

    const message = await this.prisma.message.create({
      data: {
        type: createMessageDto.type,
        contactId: createMessageDto.contactId,
        listId: createMessageDto.listId,
        templateId: createMessageDto.templateId,
        content: createMessageDto.content,
        templateParams: createMessageDto.templateParams,
        scheduledAt: createMessageDto.scheduledAt,
        status,
        createdBy: userId,
      },
      include: {
        template: true,
        list: {
          include: {
            listContacts: {
              include: { contact: true },
            },
          },
        },
      },
    });

    if (!createMessageDto.scheduledAt) {
      this.processMessage(message.id);
    }

    return message;
  }

  async processMessage(messageId: number) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
      include: {
        template: true,
        list: {
          include: {
            listContacts: {
              include: { contact: true },
            },
          },
        },
      },
    });

    if (!message) {
      this.logger.error(`Mensagem ${messageId} não encontrada`);
      return;
    }

    await this.prisma.message.update({
      where: { id: messageId },
      data: { status: MessageStatus.PROCESSING },
    });

    try {
      if (message.type === MessageType.INDIVIDUAL) {
        const contact = await this.prisma.contact.findUnique({
          where: { id: message.contactId },
        });

        if (contact) {
          await this.sendToContact(message, contact);
        }
      } else if (message.type === MessageType.GROUP && message.list) {
        for (const listContact of message.list.listContacts) {
          await this.sendToContact(message, listContact.contact);
        }
      }

      await this.prisma.message.update({
        where: { id: messageId },
        data: { status: MessageStatus.COMPLETED },
      });
    } catch (error) {
      this.logger.error(
        `Erro ao processar mensagem ${messageId}: ${error.message}`,
      );

      await this.prisma.message.update({
        where: { id: messageId },
        data: { status: MessageStatus.FAILED },
      });
    }
  }

  private async sendToContact(message: any, contact: any) {
    let result;

    if (message.template) {
      result = await this.whatsappService.sendTemplateMessage({
        to: contact.phone,
        templateName: message.template.name,
        languageCode: message.template.language,
        components: message.templateParams?.components,
      });
    } else if (message.content) {
      result = await this.whatsappService.sendTextMessage({
        to: contact.phone,
        text: message.content,
      });
    } else {
      this.logger.error(
        `Mensagem ${message.id} não possui template nem conteúdo`,
      );
      return;
    }

    await this.prisma.messageLog.create({
      data: {
        messageId: message.id,
        contactId: contact.id,
        whatsappMessageId: result.messageId,
        status: result.success ? MessageLogStatus.SENT : MessageLogStatus.FAILED,
        errorMessage: result.error,
        sentAt: result.success ? new Date() : null,
      },
    });
  }

  async findAll(query: QueryMessagesDto) {
    const { type, status, page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        include: {
          creator: { select: { id: true, name: true } },
          template: { select: { id: true, name: true } },
          list: { select: { id: true, name: true } },
          _count: { select: { logs: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.message.count({ where }),
    ]);

    return {
      data: messages,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const message = await this.prisma.message.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true } },
        template: true,
        list: {
          include: {
            listContacts: {
              include: { contact: true },
            },
          },
        },
        logs: {
          include: {
            contact: { select: { id: true, name: true, phone: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!message) {
      throw new NotFoundException('Mensagem não encontrada');
    }

    return message;
  }

  async getMessageLogs(messageId: number) {
    const message = await this.findOne(messageId);

    return {
      message: {
        id: message.id,
        type: message.type,
        status: message.status,
        createdAt: message.createdAt,
      },
      logs: message.logs,
      stats: {
        total: message.logs.length,
        sent: message.logs.filter((l) => l.status === MessageLogStatus.SENT)
          .length,
        delivered: message.logs.filter(
          (l) => l.status === MessageLogStatus.DELIVERED,
        ).length,
        read: message.logs.filter((l) => l.status === MessageLogStatus.READ)
          .length,
        failed: message.logs.filter((l) => l.status === MessageLogStatus.FAILED)
          .length,
      },
    };
  }

  async retryFailed(messageId: number) {
    const message = await this.findOne(messageId);

    const failedLogs = message.logs.filter(
      (log) =>
        log.status === MessageLogStatus.FAILED && log.retryCount < MAX_RETRIES,
    );

    if (failedLogs.length === 0) {
      throw new BadRequestException(
        'Não há logs com falha elegíveis para retry',
      );
    }

    for (const log of failedLogs) {
      const contact = await this.prisma.contact.findUnique({
        where: { id: log.contactId },
      });

      if (!contact) continue;

      let result;

      if (message.template) {
        result = await this.whatsappService.sendTemplateMessage({
          to: contact.phone,
          templateName: message.template.name,
          languageCode: message.template.language,
          components: (message.templateParams as any)?.components,
        });
      } else if (message.content) {
        result = await this.whatsappService.sendTextMessage({
          to: contact.phone,
          text: message.content,
        });
      }

      if (result) {
        await this.prisma.messageLog.update({
          where: { id: log.id },
          data: {
            status: result.success
              ? MessageLogStatus.SENT
              : MessageLogStatus.FAILED,
            whatsappMessageId: result.messageId,
            errorMessage: result.error,
            retryCount: log.retryCount + 1,
            sentAt: result.success ? new Date() : null,
          },
        });
      }
    }

    return { message: 'Retry executado', retriedCount: failedLogs.length };
  }
}

