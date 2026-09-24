import { QueryFailedError } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Payment, PaymentMethod, PaymentStatus } from '../entities/payment.entity';
import { Booking } from '../entities/booking.entity';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { CreatePaymentDto, UpdatePaymentDto } from '../validation/payment.validation';

const paymentRepository = AppDataSource.getRepository(Payment);
const bookingRepository = AppDataSource.getRepository(Booking);

export interface SafePayment {
  id: number;
  bookingId: string;
  paymentMethod: PaymentMethod | null;
  amount: string;
  paymentStatus: PaymentStatus;
  transactionRef: string | null;
  description: string | null;
  createdAt: Date;
}

function toSafePayment(payment: Payment): SafePayment {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    paymentMethod: payment.paymentMethod,
    amount: payment.amount,
    paymentStatus: payment.paymentStatus,
    transactionRef: payment.transactionRef,
    description: payment.description,
    createdAt: payment.createdAt,
  };
}

/**
 * `payments.bookingId` is UNIQUE at the database level (one payment per
 * booking). This pre-check gives a clean message; the catch block below is
 * the real guarantee against a concurrent duplicate, the same
 * check-then-translate pattern used throughout this project
 * (room.service.ts for room numbers, booking.service.ts for the slot).
 */
function translateDuplicateKeyError(error: unknown): never {
  const isDuplicateKey =
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === 'ER_DUP_ENTRY';

  if (isDuplicateKey) {
    throw new ConflictError('A payment already exists for this booking');
  }
  throw error;
}

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  unpaid: ['paid'],
  paid: ['refunded'],
  refunded: [],
};

function assertPaymentTransition(current: PaymentStatus, target: PaymentStatus): void {
  if (!PAYMENT_TRANSITIONS[current].includes(target)) {
    throw new ConflictError(`Cannot transition payment from "${current}" to "${target}"`);
  }
}

export async function createPayment(dto: CreatePaymentDto): Promise<SafePayment> {
  const booking = await bookingRepository.findOne({ where: { id: dto.bookingId } });
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }

  const existing = await paymentRepository.findOne({ where: { bookingId: dto.bookingId } });
  if (existing) {
    throw new ConflictError('A payment already exists for this booking');
  }

  const payment = paymentRepository.create({
    bookingId: dto.bookingId,
    amount: dto.amount.toFixed(2),
    paymentMethod: (dto.paymentMethod as PaymentMethod) ?? null,
    paymentStatus: (dto.paymentStatus as PaymentStatus) ?? 'unpaid',
    transactionRef: dto.transactionRef ?? null,
    description: dto.description ?? null,
  });

  try {
    const saved = await paymentRepository.save(payment);
    return toSafePayment(saved);
  } catch (error) {
    translateDuplicateKeyError(error);
  }
}

export interface ListPaymentsQuery {
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
}

export async function listPayments(query: ListPaymentsQuery): Promise<SafePayment[]> {
  const where: { paymentStatus?: PaymentStatus; paymentMethod?: PaymentMethod } = {};
  if (query.paymentStatus !== undefined) where.paymentStatus = query.paymentStatus;
  if (query.paymentMethod !== undefined) where.paymentMethod = query.paymentMethod;

  const payments = await paymentRepository.find({ where, order: { createdAt: 'DESC', id: 'DESC' } });
  return payments.map(toSafePayment);
}

export async function getPaymentById(id: number): Promise<SafePayment> {
  const payment = await paymentRepository.findOne({ where: { id } });
  if (!payment) {
    throw new NotFoundError('Payment not found');
  }
  return toSafePayment(payment);
}

export async function getPaymentByBookingId(bookingId: string): Promise<SafePayment> {
  const payment = await paymentRepository.findOne({ where: { bookingId } });
  if (!payment) {
    throw new NotFoundError('Payment not found');
  }
  return toSafePayment(payment);
}

export async function updatePayment(id: number, dto: UpdatePaymentDto): Promise<SafePayment> {
  const payment = await paymentRepository.findOne({ where: { id } });
  if (!payment) {
    throw new NotFoundError('Payment not found');
  }
  if (payment.paymentStatus === 'refunded') {
    throw new ConflictError('Cannot modify a refunded payment');
  }

  if (dto.amount !== undefined) payment.amount = dto.amount.toFixed(2);
  if (dto.paymentMethod !== undefined) payment.paymentMethod = dto.paymentMethod as PaymentMethod;
  if (dto.transactionRef !== undefined) payment.transactionRef = dto.transactionRef;
  if (dto.description !== undefined) payment.description = dto.description;

  await paymentRepository.save(payment);
  return toSafePayment(payment);
}

export async function updatePaymentStatus(id: number, paymentStatus: string): Promise<SafePayment> {
  const status = paymentStatus as PaymentStatus;
  if (!(status in PAYMENT_TRANSITIONS)) {
    throw new BadRequestError('Invalid paymentStatus');
  }

  const payment = await paymentRepository.findOne({ where: { id } });
  if (!payment) {
    throw new NotFoundError('Payment not found');
  }

  assertPaymentTransition(payment.paymentStatus, status);
  payment.paymentStatus = status;
  await paymentRepository.save(payment);
  return toSafePayment(payment);
}
