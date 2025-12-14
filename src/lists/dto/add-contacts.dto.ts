import { IsArray, IsInt, IsNotEmpty } from 'class-validator';

export class AddContactsDto {
  @IsArray()
  @IsNotEmpty()
  @IsInt({ each: true })
  contactIds: number[];
}

