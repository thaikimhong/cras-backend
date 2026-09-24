import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class RegisterDto {
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  username!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName!: string;

  /** Required (unlike CreateUserDto's optional tel): this is the key register()
   *  uses to find and claim an existing guest-booking record. */
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  tel!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  email?: string;
}
