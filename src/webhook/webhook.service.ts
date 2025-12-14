import { Injectable, Logger } from '@nestjs/common';
import { MessageLogStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

interface WhatsAppWebhookEntry {
  id: string;
  changes: Array<{
    value: {
      messaging_product: string;
      metadata: {
        display_phone_number: string;
        phone_number_id: string;
      };
      statuses?: Array<{
        id: string;
        status: string;
        timestamp: string;
        recipient_id: string;
        errors?: Array<{
          code: number;
          title: string;
          message: string;
        }>;
      }>;
      messages?: Array<{
        from: string;
        id: string;
        timestamp: string;
        type: string;
        text?: { body: string };
      }>;
    };
    field: string;
  }>;
}

interface WhatsAppWebhookPayload {
  object: string;
  entry: WhatsAppWebhookEntry[];
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private prisma: PrismaService) {}

  async processWebhook(payload: WhatsAppWebhookPayload) {
    if (payload.object !== 'whatsapp_business_account') {
      this.logger.warn(`Webhook ignorado: object=${payload.object}`);
      return;
    }

    for (const entry of payload.entry) {
      for (const change of entry.changes) {
        if (change.field === 'messages') {
          await this.processMessageStatus(change.value);
        }
      }
    }
  }

  private async processMessageStatus(value: any) {
    if (value.statuses) {
      for (const status of value.statuses) {
        await this.updateMessageLogStatus(status);
      }
    }

    if (value.messages) {
      for (const message of value.messages) {
        this.logger.log(
          `Mensagem recebida de ${message.from}: ${message.type}`,
        );
      }
    }
  }

  private async updateMessageLogStatus(status: any) {
    const { id: whatsappMessageId, status: statusType, timestamp, errors } = status;

    const log = await this.prisma.messageLog.findFirst({
      where: { whatsappMessageId },
    });

    if (!log) {
      this.logger.warn(
        `Log não encontrado para whatsappMessageId: ${whatsappMessageId}`,
      );
      return;
    }

    const updateData: any = {};

    switch (statusType) {
      case 'sent':
        updateData.status = MessageLogStatus.SENT;
        updateData.sentAt = new Date(parseInt(timestamp) * 1000);
        break;

      case 'delivered':
        updateData.status = MessageLogStatus.DELIVERED;
        updateData.deliveredAt = new Date(parseInt(timestamp) * 1000);
        break;

      case 'read':
        updateData.status = MessageLogStatus.READ;
        updateData.readAt = new Date(parseInt(timestamp) * 1000);
        break;

      case 'failed':
        updateData.status = MessageLogStatus.FAILED;
        if (errors && errors.length > 0) {
          updateData.errorMessage = errors
            .map((e: any) => `${e.code}: ${e.title} - ${e.message}`)
            .join('; ');
        }
        break;

      default:
        this.logger.warn(`Status desconhecido: ${statusType}`);
        return;
    }

    await this.prisma.messageLog.update({
      where: { id: log.id },
      data: updateData,
    });

    this.logger.log(
      `Log ${log.id} atualizado para status: ${updateData.status}`,
    );
  }
}

