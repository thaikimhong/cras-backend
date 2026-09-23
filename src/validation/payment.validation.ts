import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength } from 'class-validator';

const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'qr'] as const;
const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const;

export class CreatePaymentDto {
  @IsString()
  @IsNotEmpty()
  bookingId!: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount!: number;

  @IsOptional()
  @IsIn(PAYMENT_METHODS)
  paymentMethod?: string;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  paymentStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  transactionRef?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdatePaymentDto {
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount?: number;

  @IsOptional()
  @IsIn(PAYMENT_METHODS)
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  transactionRef?: string;

  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdatePaymentStatusDto {
  @IsIn(PAYMENT_STATUSES)
  paymentStatus!: string;
}
