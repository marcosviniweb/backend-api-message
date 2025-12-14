import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

export interface SendMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface TemplateMessage {
  to: string;
  templateName: string;
  languageCode: string;
  components?: any[];
}

export interface TextMessage {
  to: string;
  text: string;
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private readonly apiUrl: string;
  private readonly phoneNumberId: string;
  private readonly accessToken: string;

  constructor(
    private configService: ConfigService,
    private httpService: HttpService,
  ) {
    this.apiUrl = this.configService.get<string>('whatsapp.apiUrl');
    this.phoneNumberId = this.configService.get<string>(
      'whatsapp.phoneNumberId',
    );
    this.accessToken = this.configService.get<string>('whatsapp.accessToken');
  }

  private getHeaders() {
    return {
      Authorization: `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  async sendTemplateMessage(message: TemplateMessage): Promise<SendMessageResult> {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: message.to,
        type: 'template',
        template: {
          name: message.templateName,
          language: {
            code: message.languageCode,
          },
          components: message.components || [],
        },
      };

      const url = `${this.apiUrl}/${this.phoneNumberId}/messages`;

      const response = await firstValueFrom(
        this.httpService.post(url, payload, { headers: this.getHeaders() }),
      );

      this.logger.log(`Mensagem template enviada para ${message.to}`);

      return {
        success: true,
        messageId: response.data.messages?.[0]?.id,
      };
    } catch (error) {
      const errorMessage =
        error.response?.data?.error?.message || error.message;
      this.logger.error(
        `Erro ao enviar mensagem template para ${message.to}: ${errorMessage}`,
      );

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async sendTextMessage(message: TextMessage): Promise<SendMessageResult> {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: message.to,
        type: 'text',
        text: {
          preview_url: false,
          body: message.text,
        },
      };

      const url = `${this.apiUrl}/${this.phoneNumberId}/messages`;

      const response = await firstValueFrom(
        this.httpService.post(url, payload, { headers: this.getHeaders() }),
      );

      this.logger.log(`Mensagem de texto enviada para ${message.to}`);

      return {
        success: true,
        messageId: response.data.messages?.[0]?.id,
      };
    } catch (error) {
      const errorMessage =
        error.response?.data?.error?.message || error.message;
      this.logger.error(
        `Erro ao enviar mensagem de texto para ${message.to}: ${errorMessage}`,
      );

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async getMessageTemplates(): Promise<any[]> {
    try {
      const url = `${this.apiUrl}/${this.phoneNumberId}/message_templates`;

      const response = await firstValueFrom(
        this.httpService.get(url, { headers: this.getHeaders() }),
      );

      return response.data.data || [];
    } catch (error) {
      this.logger.error(
        `Erro ao buscar templates: ${error.response?.data?.error?.message || error.message}`,
      );
      return [];
    }
  }

  async getBusinessProfile(): Promise<any> {
    try {
      const url = `${this.apiUrl}/${this.phoneNumberId}/whatsapp_business_profile`;

      const response = await firstValueFrom(
        this.httpService.get(url, { headers: this.getHeaders() }),
      );

      return response.data.data?.[0] || null;
    } catch (error) {
      this.logger.error(
        `Erro ao buscar perfil do negócio: ${error.response?.data?.error?.message || error.message}`,
      );
      return null;
    }
  }
}

