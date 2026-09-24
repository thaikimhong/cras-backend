import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  slotId!: number;

  @IsOptional()
  @IsInt()
  patientId?: number;

  @IsOptional()
  @IsString()
  complaintNotes?: string;
}
