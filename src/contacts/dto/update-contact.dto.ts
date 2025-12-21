import {
  IsEmail,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  IsDateString,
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

  // CPF
  @IsString()
  @IsOptional()
  @Matches(/^\d{3}\.\d{3}\.\d{3}-\d{2}$|^\d{11}$/, {
    message: 'CPF deve estar no formato XXX.XXX.XXX-XX ou apenas números',
  })
  cpf?: string;

  // Data de nascimento
  @IsDateString()
  @IsOptional()
  nasc?: string;

  // Campos de endereço
  @IsString()
  @IsOptional()
  bairro?: string;

  @IsString()
  @IsOptional()
  rua?: string;

  @IsString()
  @IsOptional()
  endereco?: string;

  @IsString()
  @IsOptional()
  numero?: string;

  @IsString()
  @IsOptional()
  cidade?: string;

  // Lote
  @IsString()
  @IsOptional()
  lote?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
