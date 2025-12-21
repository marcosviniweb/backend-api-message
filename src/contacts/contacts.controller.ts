import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ContactsService } from './contacts.service';
import {
  CreateContactDto,
  UpdateContactDto,
  ImportContactsDto,
} from './dto';
import { CurrentUser } from '../common/decorators';
import { multerOptions } from './interceptors/file-upload.interceptor';
import * as fs from 'fs';

@Controller('contacts')
export class ContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  create(
    @Body() createContactDto: CreateContactDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.contactsService.create(createContactDto, user.id);
  }

  @Post('import')
  importContacts(
    @Body() importDto: ImportContactsDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.contactsService.importContacts(importDto, user.id);
  }

  @Post('import/file')
  @UseInterceptors(FileInterceptor('file', multerOptions))
  async importFromFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: number },
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo não fornecido');
    }

    try {
      return await this.contactsService.importFromFile(file.path, user.id);
    } finally {
      // Remove o arquivo após processar
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    }
  }

  @Get()
  findAll(@Query('search') search?: string) {
    return this.contactsService.findAll(search);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.contactsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateContactDto: UpdateContactDto,
  ) {
    return this.contactsService.update(id, updateContactDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.contactsService.remove(id);
  }
}
