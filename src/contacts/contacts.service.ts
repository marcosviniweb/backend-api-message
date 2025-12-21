import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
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
  private readonly logger = new Logger(ContactsService.name);
  private readonly BATCH_SIZE = 500;
  private readonly PHONE_QUERY_CHUNK_SIZE = 1000;

  constructor(private prisma: PrismaService) {}

  /**
   * Normaliza o telefone removendo espaços e caracteres especiais
   */
  private normalizePhone(phone: string): string {
    return phone.trim().replace(/\s+/g, '');
  }

  /**
   * Converte string de data para Date
   */
  private parseDate(dateString?: string): Date | undefined {
    if (!dateString) return undefined;
    
    // Formato YYYY-MM-DD
    const dateMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateMatch) {
      const [, year, month, day] = dateMatch;
      return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    }
    
    return undefined;
  }

  /**
   * Prepara os dados do contato para salvar no banco
   */
  private prepareContactData(
    contactDto: CreateContactDto,
    userId: number,
  ): any {
    const {
      bairro,
      rua,
      endereco,
      numero,
      cidade,
      cpf,
      nasc,
      lote,
      metadata,
      ...rest
    } = contactDto;

    const data: any = {
      ...rest,
      createdBy: userId,
    };

    if (contactDto.phone) {
      data.phone = this.normalizePhone(contactDto.phone);
    }

    // Campos específicos (não vão para metadata)
    if (cpf) data.cpf = cpf;
    if (nasc) data.nasc = this.parseDate(nasc);
    if (bairro) data.bairro = bairro;
    if (rua) data.rua = rua;
    if (endereco) data.endereco = endereco;
    if (numero) data.numero = numero;
    if (cidade) data.cidade = cidade;
    if (lote) data.lote = lote;

    // Metadata apenas para campos extras não mapeados
    if (metadata && Object.keys(metadata).length > 0) {
      data.metadata = metadata;
    }

    return data;
  }

  /**
   * Prepara dados para atualização - sobrescreve campos NULL ou vazios com novos valores
   */
  private prepareContactDataForUpdate(
    newContact: CreateContactDto,
    currentContact: any,
  ): any {
    const updateData: any = {};

    // Atualizar campos que estão NULL ou vazios no contato atual, OU sempre atualizar se novo valor fornecido
    if (newContact.name) {
      if (!currentContact.name || currentContact.name.trim() === '') {
        updateData.name = newContact.name;
      }
    }

    if (newContact.email) {
      if (!currentContact.email || currentContact.email.trim() === '') {
        updateData.email = newContact.email;
      }
    }

    if (newContact.cpf) {
      if (!currentContact.cpf || currentContact.cpf.trim() === '') {
        updateData.cpf = newContact.cpf;
      }
    }

    // Data de nascimento - sempre atualizar se fornecido (mesmo que já exista, para corrigir NULL)
    if (newContact.nasc) {
      updateData.nasc = this.parseDate(newContact.nasc);
    }

    if (newContact.bairro) {
      if (!currentContact.bairro || currentContact.bairro.trim() === '') {
        updateData.bairro = newContact.bairro;
      }
    }

    if (newContact.rua) {
      if (!currentContact.rua || currentContact.rua.trim() === '') {
        updateData.rua = newContact.rua;
      }
    }

    if (newContact.endereco) {
      if (!currentContact.endereco || currentContact.endereco.trim() === '') {
        updateData.endereco = newContact.endereco;
      }
    }

    if (newContact.numero) {
      if (!currentContact.numero || currentContact.numero.trim() === '') {
        updateData.numero = newContact.numero;
      }
    }

    if (newContact.cidade) {
      if (!currentContact.cidade || currentContact.cidade.trim() === '') {
        updateData.cidade = newContact.cidade;
      }
    }

    if (newContact.lote) {
      if (!currentContact.lote || currentContact.lote.trim() === '') {
        updateData.lote = newContact.lote;
      }
    }

    // Metadata - mesclar se ambos existirem
    if (newContact.metadata && Object.keys(newContact.metadata).length > 0) {
      const currentMetadata = currentContact.metadata || {};
      updateData.metadata = { ...currentMetadata, ...newContact.metadata };
    }

    return updateData;
  }

  async create(createContactDto: CreateContactDto, userId: number) {
    // Validação: pelo menos telefone OU nome deve estar presente
    if (!createContactDto.phone && !createContactDto.name) {
      throw new BadRequestException(
        'Pelo menos telefone ou nome deve ser fornecido',
      );
    }

    const data = this.prepareContactData(createContactDto, userId);

    // Se tem telefone, verifica se já existe
    if (data.phone) {
      const existingContact = await this.prisma.contact.findUnique({
        where: { phone: data.phone },
      });

      if (existingContact) {
        throw new ConflictException('Telefone já cadastrado');
      }
    }

    return this.prisma.contact.create({
      data,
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
    const startTime = Date.now();
    this.logger.log(`Iniciando importação do arquivo: ${filePath}`);

    const fileExtension = filePath.split('.').pop()?.toLowerCase();

    let contacts: CreateContactDto[];

    try {
      this.logger.log('Lendo arquivo...');
      if (fileExtension === 'csv') {
        contacts = await FileParserUtil.parseCSV(filePath);
      } else if (['xlsx', 'xls'].includes(fileExtension || '')) {
        contacts = await FileParserUtil.parseExcel(filePath);
      } else {
        throw new BadRequestException(
          'Formato de arquivo não suportado. Use CSV ou Excel (.xlsx, .xls)',
        );
      }

      this.logger.log(`Arquivo lido: ${contacts.length} contatos encontrados após parsing`);

      if (contacts.length === 0) {
        this.logger.warn('Nenhum contato válido encontrado. Verifique:');
        this.logger.warn('1. Se as colunas estão nomeadas corretamente (NOME, TELEFONE, etc)');
        this.logger.warn('2. Se há pelo menos telefone OU nome em cada linha');
        this.logger.warn('3. Se os valores não estão marcados como *** ou vazios');
        
        throw new BadRequestException(
          'Arquivo vazio ou sem dados válidos (telefone ou nome). Verifique os logs para mais detalhes.',
        );
      }

      const result = await this.importContacts(
        { contacts },
        userId,
      );

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      this.logger.log(
        `Importação concluída em ${duration}s: ${result.success} sucessos, ${result.failed} falhas`,
      );

      return result;
    } catch (error) {
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      this.logger.error(
        `Erro na importação após ${duration}s: ${error.message}`,
      );

      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        `Erro ao processar arquivo: ${error.message}`,
      );
    }
  }

  async importContacts(importDto: ImportContactsDto, userId: number) {
    const startTime = Date.now();
    const totalContacts = importDto.contacts.length;

    this.logger.log(`Iniciando importação de ${totalContacts} contatos`);

    if (importDto.contacts.length === 0) {
      throw new BadRequestException('Nenhum contato fornecido');
    }

    const validContacts = importDto.contacts.filter((c) => c.phone || c.name);

    this.logger.log(`${validContacts.length} contatos válidos após filtro (de ${totalContacts} total)`);

    if (validContacts.length === 0) {
      throw new BadRequestException(
        'Nenhum contato válido (pelo menos telefone ou nome deve estar presente)',
      );
    }

    this.logger.log('Normalizando telefones...');
    const normalizedContacts = validContacts.map((contact) => ({
      ...contact,
      phone: contact.phone ? this.normalizePhone(contact.phone) : undefined,
    }));

    const contactsWithPhone = normalizedContacts.filter((c) => c.phone);
    const contactsWithoutPhone = normalizedContacts.filter((c) => !c.phone);

    const phones = contactsWithPhone.map((c) => c.phone!);

    this.logger.log(
      `Verificando ${phones.length} telefones existentes no banco...`,
    );
    const existingPhones = new Set<string>();

    for (
      let i = 0;
      i < phones.length;
      i += this.PHONE_QUERY_CHUNK_SIZE
    ) {
      const phoneChunk = phones.slice(i, i + this.PHONE_QUERY_CHUNK_SIZE);
      const existingContacts = await this.prisma.contact.findMany({
        where: {
          phone: { in: phoneChunk },
        },
        select: { phone: true },
      });

      existingContacts.forEach((c) => {
        if (c.phone) {
          existingPhones.add(c.phone);
        }
      });

      if (i % (this.PHONE_QUERY_CHUNK_SIZE * 5) === 0) {
        this.logger.log(
          `Verificação de telefones: ${i}/${phones.length} processados`,
        );
      }
    }

    this.logger.log(
      `${existingPhones.size} telefones já existem no banco - serão atualizados`,
    );

    // Separar contatos para criar e atualizar
    const contactsToCreate = [
      ...contactsWithPhone.filter((c) => !existingPhones.has(c.phone!)),
      ...contactsWithoutPhone,
    ];
    const contactsToUpdate = contactsWithPhone.filter((c) =>
      existingPhones.has(c.phone!),
    );

    const results = {
      success: 0,
      updated: 0,
      failed: 0,
      errors: [] as { phone?: string; name?: string; error: string }[],
    };

    this.logger.log(
      `Criando ${contactsToCreate.length} contatos novos e atualizando ${contactsToUpdate.length} existentes...`,
    );

    // Criar novos contatos
    if (contactsToCreate.length > 0) {
      for (let i = 0; i < contactsToCreate.length; i += this.BATCH_SIZE) {
        const batch = contactsToCreate.slice(i, i + this.BATCH_SIZE);

        try {
          const batchData = batch.map((contact) =>
            this.prepareContactData(contact, userId),
          );

          await this.prisma.contact.createMany({
            data: batchData,
            skipDuplicates: true,
          });

          results.success += batch.length;

          if ((i + batch.length) % 1000 === 0 || i + batch.length === contactsToCreate.length) {
            const progress = ((i + batch.length) / contactsToCreate.length * 100).toFixed(1);
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
            this.logger.log(
              `Criação: ${progress}% (${i + batch.length}/${contactsToCreate.length}) - ${elapsed}s`,
            );
          }
        } catch (error) {
          this.logger.warn(
            `Erro no batch de criação ${i}-${i + batch.length}, tentando individualmente...`,
          );

          for (const contact of batch) {
            try {
              await this.create(contact, userId);
              results.success++;
            } catch (err) {
              results.failed++;
              if (results.errors.length < 100) {
                results.errors.push({
                  phone: contact.phone,
                  name: contact.name,
                  error: `Erro ao criar contato: ${err instanceof Error ? err.message : 'Erro desconhecido'}`,
                });
              }
            }
          }
        }
      }
    }

    // Atualizar contatos existentes
    if (contactsToUpdate.length > 0) {
      this.logger.log(`Atualizando ${contactsToUpdate.length} contatos existentes...`);
      
      // Buscar IDs dos contatos existentes
      const phonesToUpdate = contactsToUpdate.map((c) => c.phone!);
      const existingContactsMap = new Map<string, number>();
      
      for (let i = 0; i < phonesToUpdate.length; i += this.PHONE_QUERY_CHUNK_SIZE) {
        const phoneChunk = phonesToUpdate.slice(i, i + this.PHONE_QUERY_CHUNK_SIZE);
        const existingContacts = await this.prisma.contact.findMany({
          where: {
            phone: { in: phoneChunk },
          },
          select: { id: true, phone: true },
        });

        existingContacts.forEach((c) => {
          if (c.phone) {
            existingContactsMap.set(c.phone, c.id);
          }
        });
      }

      // Atualizar em lotes
      for (let i = 0; i < contactsToUpdate.length; i += this.BATCH_SIZE) {
        const batch = contactsToUpdate.slice(i, i + this.BATCH_SIZE);

        for (const contact of batch) {
          try {
            const contactId = existingContactsMap.get(contact.phone!);
            if (!contactId) {
              results.failed++;
              continue;
            }

            // Buscar contato atual para mesclar dados (sobrescrever apenas NULL)
            const currentContact = await this.prisma.contact.findUnique({
              where: { id: contactId },
            });

            if (!currentContact) {
              results.failed++;
              continue;
            }

            // Preparar dados para atualização - sobrescrever apenas campos NULL ou vazios
            const updateData = this.prepareContactDataForUpdate(contact, currentContact);

            await this.prisma.contact.update({
              where: { id: contactId },
              data: updateData,
            });

            results.updated++;

            if ((i + batch.indexOf(contact) + 1) % 500 === 0) {
              const progress = (((i + batch.indexOf(contact) + 1) / contactsToUpdate.length) * 100).toFixed(1);
              const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
              this.logger.log(
                `Atualização: ${progress}% (${i + batch.indexOf(contact) + 1}/${contactsToUpdate.length}) - ${elapsed}s`,
              );
            }
          } catch (err) {
            results.failed++;
            if (results.errors.length < 100) {
              results.errors.push({
                phone: contact.phone,
                name: contact.name,
                error: `Erro ao atualizar contato: ${err instanceof Error ? err.message : 'Erro desconhecido'}`,
              });
            }
          }
        }
      }
    }

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    this.logger.log(
      `Importação concluída em ${duration}s: ${results.success} criados, ${results.updated} atualizados, ${results.failed} falhas`,
    );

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

    const {
      bairro,
      rua,
      endereco,
      numero,
      cidade,
      cpf,
      nasc,
      lote,
      metadata,
      ...rest
    } = updateContactDto;

    const updateData: any = { ...rest };

    if (updateContactDto.phone) {
      updateData.phone = this.normalizePhone(updateContactDto.phone);
    }

    // Campos específicos
    if (cpf !== undefined) updateData.cpf = cpf;
    if (nasc !== undefined) updateData.nasc = this.parseDate(nasc);
    if (bairro !== undefined) updateData.bairro = bairro;
    if (rua !== undefined) updateData.rua = rua;
    if (endereco !== undefined) updateData.endereco = endereco;
    if (numero !== undefined) updateData.numero = numero;
    if (cidade !== undefined) updateData.cidade = cidade;
    if (lote !== undefined) updateData.lote = lote;

    // Metadata apenas para campos extras
    if (metadata !== undefined) {
      updateData.metadata = metadata;
    }

    return this.prisma.contact.update({
      where: { id },
      data: updateData,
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
