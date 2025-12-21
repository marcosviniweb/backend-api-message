import { IsArray, IsNotEmpty, ArrayMinSize, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateContactDto } from './create-contact.dto';

export class ImportContactsDto {
  @IsArray()
  @IsNotEmpty()
  @ArrayMinSize(1, { message: 'Deve conter pelo menos um contato' })
  @ValidateNested({ each: true })
  @Type(() => CreateContactDto)
  contacts: CreateContactDto[];
}
