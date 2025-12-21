import { IsArray, IsInt, IsNotEmpty, ArrayMinSize } from 'class-validator';

export class AddContactsDto {
  @IsArray()
  @IsNotEmpty()
  @ArrayMinSize(1, { message: 'Deve conter pelo menos um contato' })
  @IsInt({ each: true })
  contactIds: number[];
}
