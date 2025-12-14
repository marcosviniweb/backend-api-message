import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import { ListsService } from './lists.service';
import { CreateListDto, UpdateListDto, AddContactsDto } from './dto';
import { CurrentUser } from '../common/decorators';

@Controller('lists')
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post()
  create(
    @Body() createListDto: CreateListDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.listsService.create(createListDto, user.id);
  }

  @Get()
  findAll() {
    return this.listsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.listsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateListDto: UpdateListDto,
  ) {
    return this.listsService.update(id, updateListDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.listsService.remove(id);
  }

  @Post(':id/contacts')
  addContacts(
    @Param('id', ParseIntPipe) id: number,
    @Body() addContactsDto: AddContactsDto,
  ) {
    return this.listsService.addContacts(id, addContactsDto);
  }

  @Delete(':id/contacts/:contactId')
  removeContact(
    @Param('id', ParseIntPipe) id: number,
    @Param('contactId', ParseIntPipe) contactId: number,
  ) {
    return this.listsService.removeContact(id, contactId);
  }

  @Get(':id/contacts')
  getListContacts(@Param('id', ParseIntPipe) id: number) {
    return this.listsService.getListContacts(id);
  }
}

