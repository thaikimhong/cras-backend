import { Request, Response } from 'express';
import * as paymentService from '../services/payment.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';
import { optionalEnumQuery } from '../utils/query';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../entities/payment.entity';
import { CreatePaymentDto, UpdatePaymentDto, UpdatePaymentStatusDto } from '../validation/payment.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid payment id');
  }
  return id;
}

function parseBookingIdParam(raw: string | string[]): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    throw new BadRequestError('Invalid booking id');
  }
  return value;
}

export async function createPayment(req: Request, res: Response) {
  const dto = req.body as CreatePaymentDto;
  const payment = await paymentService.createPayment(dto);
  res.status(201).json(success('Payment created', payment));
}

export async function listPayments(req: Request, res: Response) {
  const payments = await paymentService.listPayments({
    paymentStatus: optionalEnumQuery(req.query.paymentStatus, 'paymentStatus', PAYMENT_STATUSES),
    paymentMethod: optionalEnumQuery(req.query.paymentMethod, 'paymentMethod', PAYMENT_METHODS),
  });
  res.status(200).json(success('Payments retrieved', payments));
}

export async function getPayment(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const payment = await paymentService.getPaymentById(id);
  res.status(200).json(success('Payment retrieved', payment));
}

export async function getPaymentByBooking(req: Request, res: Response) {
  const bookingId = parseBookingIdParam(req.params.bookingId);
  const payment = await paymentService.getPaymentByBookingId(bookingId);
  res.status(200).json(success('Payment retrieved', payment));
}

export async function updatePayment(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdatePaymentDto;
  const payment = await paymentService.updatePayment(id, dto);
  res.status(200).json(success('Payment updated', payment));
}

export async function updatePaymentStatus(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdatePaymentStatusDto;
  const payment = await paymentService.updatePaymentStatus(id, dto.paymentStatus);
  res.status(200).json(success('Payment status updated', payment));
}
