import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateContactDto,
  UpdateContactDto,
  ImportContactsDto,
} from './dto';
import { FileParserUtil } from './utils/file-parser.util';

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Normaliza o telefone removendo espaços e caracteres especiais
   */
  private normalizePhone(phone: string): string {
    return phone.trim().replace(/\s+/g, '');
  }

  async create(createContactDto: CreateContactDto, userId: number) {
    const normalizedPhone = this.normalizePhone(createContactDto.phone);

    const existingContact = await this.prisma.contact.findUnique({
      where: { phone: normalizedPhone },
    });

    if (existingContact) {
      throw new ConflictException('Telefone já cadastrado');
    }

    return this.prisma.contact.create({
      data: {
        ...createContactDto,
        phone: normalizedPhone,
        createdBy: userId,
      },
      include: {
        creator: {
          select: { id: true, name: true },
        },
        _count: {
          select: { listContacts: true },
        },
      },
    });
  }

  async importFromFile(filePath: string, userId: number) {
    const fileExtension = filePath.split('.').pop()?.toLowerCase();

    let contacts: CreateContactDto[];

    try {
      if (fileExtension === 'csv') {
        contacts = await FileParserUtil.parseCSV(filePath);
      } else if (['xlsx', 'xls'].includes(fileExtension || '')) {
        contacts = await FileParserUtil.parseExcel(filePath);
      } else {
        throw new BadRequestException(
          'Formato de arquivo não suportado. Use CSV ou Excel (.xlsx, .xls)',
        );
      }

      if (contacts.length === 0) {
        throw new BadRequestException('Arquivo vazio ou sem dados válidos');
      }

      // Usar o método de importação existente
      return this.importContacts({ contacts }, userId);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        `Erro ao processar arquivo: ${error.message}`,
      );
    }
  }

  async importContacts(importDto: ImportContactsDto, userId: number) {
    if (importDto.contacts.length === 0) {
      throw new BadRequestException('Nenhum contato fornecido');
    }

    // Normalizar telefones e remover duplicatas
    const normalizedContacts = importDto.contacts.map((contact) => ({
      ...contact,
      phone: this.normalizePhone(contact.phone),
    }));

    // Remover duplicatas por telefone
    const uniqueContacts = Array.from(
      new Map(normalizedContacts.map((c) => [c.phone, c])).values(),
    );

    const phones = uniqueContacts.map((c) => c.phone);

    // Verificar quais telefones já existem (batch query)
    const existingContacts = await this.prisma.contact.findMany({
      where: {
        phone: { in: phones },
      },
      select: { phone: true },
    });

    const existingPhones = new Set(existingContacts.map((c) => c.phone));
    const contactsToCreate = uniqueContacts.filter(
      (c) => !existingPhones.has(c.phone),
    );
    const contactsToSkip = uniqueContacts.filter((c) =>
      existingPhones.has(c.phone),
    );

    const results = {
      success: 0,
      failed: contactsToSkip.length,
      errors: [] as { phone: string; error: string }[],
    };

    // Adicionar erros de duplicatas
    contactsToSkip.forEach((contact) => {
      results.errors.push({
        phone: contact.phone,
        error: 'Telefone já cadastrado',
      });
    });

    // Criar contatos em batch (em lotes para evitar problemas)
    const batchSize = 100;
    for (let i = 0; i < contactsToCreate.length; i += batchSize) {
      const batch = contactsToCreate.slice(i, i + batchSize);

      try {
        await this.prisma.contact.createMany({
          data: batch.map((contact) => ({
            ...contact,
            createdBy: userId,
          })),
          skipDuplicates: true,
        });

        results.success += batch.length;
      } catch (error) {
        // Se falhar o batch, tentar individualmente
        for (const contact of batch) {
          try {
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
        _count: {
          select: { listContacts: true },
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
        _count: {
          select: { listContacts: true },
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
      const normalizedPhone = this.normalizePhone(updateContactDto.phone);
      updateContactDto.phone = normalizedPhone;

      const existingContact = await this.prisma.contact.findFirst({
        where: {
          phone: normalizedPhone,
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
      include: {
        creator: {
          select: { id: true, name: true },
        },
        _count: {
          select: { listContacts: true },
        },
      },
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
