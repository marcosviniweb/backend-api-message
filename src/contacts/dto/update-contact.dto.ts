import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class UpdateContactDto {
  @IsString()
  @Matches(/^\+[1-9]\d{1,14}$/, {
    message: 'O telefone deve estar no formato E.164 (ex: +5511999999999)',
  })
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

