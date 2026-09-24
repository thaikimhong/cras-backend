import { IsEmail, IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  slotId!: number;

  @IsOptional()
  @IsInt()
  patientId?: number;

  @IsOptional()
  @IsString()
  complaintNotes?: string;

  /** Required instead of patientId when booking without an account. */
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  guestName?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(20)
  guestPhone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  guestEmail?: string;
}
