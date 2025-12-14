import {
  Injectable,
  NotFoundException,
  ConflictException,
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
    await this.findOne(listId);

    const results = {
      added: 0,
      skipped: 0,
    };

    for (const contactId of addContactsDto.contactIds) {
      const contactExists = await this.prisma.contact.findUnique({
        where: { id: contactId },
      });

      if (!contactExists) {
        results.skipped++;
        continue;
      }

      const existing = await this.prisma.listContact.findUnique({
        where: {
          listId_contactId: {
            listId,
            contactId,
          },
        },
      });

      if (existing) {
        results.skipped++;
        continue;
      }

      await this.prisma.listContact.create({
        data: {
          listId,
          contactId,
        },
      });

      results.added++;
    }

    return results;
  }

  async removeContact(listId: number, contactId: number) {
    const listContact = await this.prisma.listContact.findUnique({
      where: {
        listId_contactId: {
          listId,
          contactId,
        },
      },
    });

    if (!listContact) {
      throw new NotFoundException('Contato não encontrado na lista');
    }

    await this.prisma.listContact.delete({
      where: { id: listContact.id },
    });

    return { message: 'Contato removido da lista com sucesso' };
  }

  async getListContacts(listId: number) {
    const list = await this.findOne(listId);
    return list.contacts;
  }
}

