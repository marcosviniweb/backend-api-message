import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateListDto, UpdateListDto, AddContactsDto } from './dto';

@Injectable()
export class ListsService {
  constructor(private prisma: PrismaService) {}

  async create(createListDto: CreateListDto, userId: number) {
    return this.prisma.list.create({
      data: {
        ...createListDto,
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

  async findAll() {
    const lists = await this.prisma.list.findMany({
      include: {
        creator: {
          select: { id: true, name: true },
        },
        _count: {
          select: { listContacts: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return lists.map((list) => ({
      ...list,
      contactCount: list._count.listContacts,
      _count: undefined,
    }));
  }

  async findOne(id: number) {
    const list = await this.prisma.list.findUnique({
      where: { id },
      include: {
        creator: {
          select: { id: true, name: true },
        },
        listContacts: {
          include: {
            contact: true,
          },
        },
      },
    });

    if (!list) {
      throw new NotFoundException('Lista não encontrada');
    }

    return {
      ...list,
      contacts: list.listContacts.map((lc) => lc.contact),
      listContacts: undefined,
    };
  }

  async update(id: number, updateListDto: UpdateListDto) {
    await this.findOne(id);

    return this.prisma.list.update({
      where: { id },
      data: updateListDto,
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

    await this.prisma.list.delete({
      where: { id },
    });

    return { message: 'Lista removida com sucesso' };
  }

  async addContacts(listId: number, addContactsDto: AddContactsDto) {
    // Verificar se a lista existe
    await this.findOne(listId);

    // Remover duplicatas do array
    const uniqueContactIds = [...new Set(addContactsDto.contactIds)];

    if (uniqueContactIds.length === 0) {
      throw new BadRequestException('Nenhum contato válido fornecido');
    }

    // Verificar quais contatos existem
    const existingContacts = await this.prisma.contact.findMany({
      where: {
        id: { in: uniqueContactIds },
      },
      select: { id: true },
    });

    const existingContactIds = existingContacts.map((c) => c.id);
    const invalidContactIds = uniqueContactIds.filter(
      (id) => !existingContactIds.includes(id),
    );

    // Verificar quais já estão na lista
    const existingListContacts = await this.prisma.listContact.findMany({
      where: {
        listId,
        contactId: { in: existingContactIds },
      },
      select: { contactId: true },
    });

    const alreadyInListIds = existingListContacts.map((lc) => lc.contactId);
    const contactsToAdd = existingContactIds.filter(
      (id) => !alreadyInListIds.includes(id),
    );

    // Adicionar contatos em batch
    if (contactsToAdd.length > 0) {
      await this.prisma.listContact.createMany({
        data: contactsToAdd.map((contactId) => ({
          listId,
          contactId,
        })),
        skipDuplicates: true,
      });
    }

    return {
      added: contactsToAdd.length,
      skipped: alreadyInListIds.length + invalidContactIds.length,
      invalidContactIds: invalidContactIds.length > 0 ? invalidContactIds : undefined,
      alreadyInListIds:
        alreadyInListIds.length > 0 ? alreadyInListIds : undefined,
    };
  }

  async removeContact(listId: number, contactId: number) {
    // Verificar se a lista existe
    await this.findOne(listId);

    // Verificar se o contato existe
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
    });

    if (!contact) {
      throw new NotFoundException('Contato não encontrado');
    }

    // Remover usando o unique constraint diretamente
    try {
      await this.prisma.listContact.delete({
        where: {
          listId_contactId: {
            listId,
            contactId,
          },
        },
      });
    } catch {
      throw new NotFoundException('Contato não encontrado na lista');
    }

    return { message: 'Contato removido da lista com sucesso' };
  }

  async getListContacts(listId: number) {
    const list = await this.findOne(listId);
    return list.contacts;
  }
}
