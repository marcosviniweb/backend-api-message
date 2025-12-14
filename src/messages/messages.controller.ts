import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto, QueryMessagesDto } from './dto';
import { CurrentUser } from '../common/decorators';

@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  create(
    @Body() createMessageDto: CreateMessageDto,
    @CurrentUser() user: { id: number },
  ) {
    return this.messagesService.create(createMessageDto, user.id);
  }

  @Get()
  findAll(@Query() query: QueryMessagesDto) {
    return this.messagesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.messagesService.findOne(id);
  }

  @Get(':id/logs')
  getMessageLogs(@Param('id', ParseIntPipe) id: number) {
    return this.messagesService.getMessageLogs(id);
  }

  @Post(':id/retry')
  retryFailed(@Param('id', ParseIntPipe) id: number) {
    return this.messagesService.retryFailed(id);
  }
}

