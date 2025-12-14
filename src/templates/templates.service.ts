import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTemplateDto, UpdateTemplateDto } from './dto';

@Injectable()
export class TemplatesService {
  constructor(private prisma: PrismaService) {}

  async create(createTemplateDto: CreateTemplateDto) {
    return this.prisma.template.create({
      data: createTemplateDto,
    });
  }

  async findAll(activeOnly = false) {
    const where = activeOnly ? { active: true } : {};

    return this.prisma.template.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const template = await this.prisma.template.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException('Template não encontrado');
    }

    return template;
  }

  async update(id: number, updateTemplateDto: UpdateTemplateDto) {
    await this.findOne(id);

    return this.prisma.template.update({
      where: { id },
      data: updateTemplateDto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.prisma.template.delete({
      where: { id },
    });

    return { message: 'Template removido com sucesso' };
  }

  async syncFromWhatsApp(templates: any[]) {
    const results = {
      created: 0,
      updated: 0,
    };

    for (const template of templates) {
      const existing = await this.prisma.template.findFirst({
        where: { whatsappTemplateId: template.id },
      });

      if (existing) {
        await this.prisma.template.update({
          where: { id: existing.id },
          data: {
            name: template.name,
            language: template.language,
            components: template.components,
          },
        });
        results.updated++;
      } else {
        await this.prisma.template.create({
          data: {
            name: template.name,
            whatsappTemplateId: template.id,
            language: template.language,
            components: template.components,
          },
        });
        results.created++;
      }
    }

    return results;
  }
}

