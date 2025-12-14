import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MessageType } from '@prisma/client';

export class CreateMessageDto {
  @IsEnum(MessageType)
  @IsNotEmpty()
  type: MessageType;

  @ValidateIf((o) => o.type === MessageType.INDIVIDUAL)
  @IsInt()
  @IsNotEmpty()
  contactId?: number;

  @ValidateIf((o) => o.type === MessageType.GROUP)
  @IsInt()
  @IsNotEmpty()
  listId?: number;

  @IsInt()
  @IsOptional()
  templateId?: number;

  @IsString()
  @IsOptional()
  content?: string;

  @IsObject()
  @IsOptional()
  templateParams?: Record<string, any>;

  @IsOptional()
  @Type(() => Date)
  scheduledAt?: Date;
}

