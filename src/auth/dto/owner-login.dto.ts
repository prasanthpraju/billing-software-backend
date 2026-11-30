
import {
  IsNotEmpty,
  IsString,
  MinLength,
  Matches,
} from 'class-validator';

export class OwnerLoginDto {
  @IsString()
  @Matches(/^[0-9]{10}$/, {
    message: 'Phone number must be exactly 10 digits',
  })
  phoneNumber: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;
}
