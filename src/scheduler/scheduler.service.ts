import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { MessageStatus, MessageLogStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MessagesService } from '../messages/messages.service';

const MAX_RETRIES = 3;

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private prisma: PrismaService,
    private messagesService: MessagesService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async processScheduledMessages() {
    this.logger.log('Verificando mensagens agendadas...');

    const now = new Date();

    const scheduledMessages = await this.prisma.message.findMany({
      where: {
        status: MessageStatus.SCHEDULED,
        scheduledAt: {
          lte: now,
        },
      },
      take: 10,
    });

    if (scheduledMessages.length === 0) {
      return;
    }

    this.logger.log(
      `Encontradas ${scheduledMessages.length} mensagens agendadas para processar`,
    );

    for (const message of scheduledMessages) {
      try {
        await this.messagesService.processMessage(message.id);
        this.logger.log(`Mensagem ${message.id} processada com sucesso`);
      } catch (error) {
        this.logger.error(
          `Erro ao processar mensagem ${message.id}: ${error.message}`,
        );
      }
    }
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async retryFailedMessages() {
    this.logger.log('Verificando mensagens com falha para retry...');

    const failedLogs = await this.prisma.messageLog.findMany({
      where: {
        status: MessageLogStatus.FAILED,
        retryCount: {
          lt: MAX_RETRIES,
        },
      },
      include: {
        message: true,
        contact: true,
      },
      take: 20,
    });

    if (failedLogs.length === 0) {
      return;
    }

    this.logger.log(`Encontrados ${failedLogs.length} logs com falha para retry`);

    const messageIds = [...new Set(failedLogs.map((log) => log.messageId))];

    for (const messageId of messageIds) {
      try {
        await this.messagesService.retryFailed(messageId);
        this.logger.log(`Retry executado para mensagem ${messageId}`);
      } catch (error) {
        this.logger.error(
          `Erro no retry da mensagem ${messageId}: ${error.message}`,
        );
      }
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanOldLogs() {
    this.logger.log('Limpando logs antigos...');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await this.prisma.messageLog.deleteMany({
      where: {
        createdAt: {
          lt: thirtyDaysAgo,
        },
        status: {
          in: [MessageLogStatus.DELIVERED, MessageLogStatus.READ],
        },
      },
    });

    this.logger.log(`${result.count} logs antigos removidos`);
  }

  @Cron(CronExpression.EVERY_HOUR)
  async updateStuckMessages() {
    this.logger.log('Verificando mensagens travadas...');

    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - 1);

    const result = await this.prisma.message.updateMany({
      where: {
        status: MessageStatus.PROCESSING,
        updatedAt: {
          lt: oneHourAgo,
        },
      },
      data: {
        status: MessageStatus.FAILED,
      },
    });

    if (result.count > 0) {
      this.logger.warn(`${result.count} mensagens travadas marcadas como falha`);
    }
  }
}

