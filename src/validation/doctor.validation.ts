import { IsBoolean, IsDateString, IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDoctorDto {
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  username!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName!: string;

  @IsInt()
  branchId!: number;

  @IsInt()
  departmentId!: number;

  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  gender?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  specialization?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateDoctorDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  gender?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  specialization?: string;

  // Nullable at the type level only so the service can detect and reject an
  // explicit attempt to clear a required field with a clear 400, rather than
  // silently letting `null` slip through class-validator's IsOptional skip.
  @IsOptional()
  @IsInt()
  branchId?: number | null;

  @IsOptional()
  @IsInt()
  departmentId?: number | null;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateDoctorStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
