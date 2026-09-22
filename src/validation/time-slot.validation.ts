import { IsDateString, IsInt, IsOptional, IsString, Matches } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;
const TIME_MESSAGE = 'must be a valid time in HH:mm or HH:mm:ss format';

export class CreateTimeSlotDto {
  @IsInt()
  doctorId!: number;

  @IsInt()
  roomId!: number;

  @IsDateString()
  appointmentDate!: string;

  @Matches(TIME_PATTERN, { message: `startTime ${TIME_MESSAGE}` })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: `endTime ${TIME_MESSAGE}` })
  endTime!: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateTimeSlotDto {
  @IsOptional()
  @IsInt()
  doctorId?: number;

  @IsOptional()
  @IsInt()
  roomId?: number;

  @IsOptional()
  @IsDateString()
  appointmentDate?: string;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: `startTime ${TIME_MESSAGE}` })
  startTime?: string;

  @IsOptional()
  @Matches(TIME_PATTERN, { message: `endTime ${TIME_MESSAGE}` })
  endTime?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
