import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContactDto, UpdateContactDto, ImportContactsDto } from './dto';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  async create(createContactDto: CreateContactDto, userId: number) {
    const existingContact = await this.prisma.contact.findUnique({
      where: { phone: createContactDto.phone },
    });

    if (existingContact) {
      throw new ConflictException('Telefone já cadastrado');
    }

    return this.prisma.contact.create({
      data: {
        ...createContactDto,
        createdBy: userId,
      },
    });
  }

  async importContacts(importDto: ImportContactsDto, userId: number) {
    const results = {
      success: 0,
      failed: 0,
      errors: [] as { phone: string; error: string }[],
    };

    for (const contact of importDto.contacts) {
      try {
        const existing = await this.prisma.contact.findUnique({
          where: { phone: contact.phone },
        });

        if (existing) {
          results.failed++;
          results.errors.push({
            phone: contact.phone,
            error: 'Telefone já cadastrado',
          });
          continue;
        }

        await this.prisma.contact.create({
          data: {
            ...contact,
            createdBy: userId,
          },
        });

        results.success++;
      } catch {
        results.failed++;
        results.errors.push({
          phone: contact.phone,
          error: 'Erro ao importar contato',
        });
      }
    }

    return results;
  }

  async findAll(search?: string) {
    const where = search
      ? {
          OR: [
            { name: { contains: search } },
            { phone: { contains: search } },
            { email: { contains: search } },
          ],
        }
      : {};

    return this.prisma.contact.findMany({
      where,
      include: {
        creator: {
          select: { id: true, name: true },
        },
        listContacts: {
          include: {
            list: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const contact = await this.prisma.contact.findUnique({
      where: { id },
      include: {
        creator: {
          select: { id: true, name: true },
        },
        listContacts: {
          include: {
            list: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException('Contato não encontrado');
    }

    return contact;
  }

  async update(id: number, updateContactDto: UpdateContactDto) {
    await this.findOne(id);

    if (updateContactDto.phone) {
      const existingContact = await this.prisma.contact.findFirst({
        where: {
          phone: updateContactDto.phone,
          id: { not: id },
        },
      });

      if (existingContact) {
        throw new ConflictException('Telefone já cadastrado');
      }
    }

    return this.prisma.contact.update({
      where: { id },
      data: updateContactDto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    await this.prisma.contact.delete({
      where: { id },
    });

    return { message: 'Contato removido com sucesso' };
  }
}

