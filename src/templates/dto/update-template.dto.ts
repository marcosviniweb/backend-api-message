import { IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

export class UpdateTemplateDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  whatsappTemplateId?: string;

  @IsString()
  @IsOptional()
  language?: string;

  @IsObject()
  @IsOptional()
  components?: Record<string, any>;

  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

