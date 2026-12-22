import { IsString, MaxLength } from 'class-validator';

export class DeleteAccountDto {
  /** The account's email address, typed again to confirm. */
  @IsString()
  @MaxLength(254)
  email!: string;
}
