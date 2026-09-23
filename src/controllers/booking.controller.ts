import { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import { success } from '../utils/api-response';
import { BadRequestError, UnauthorizedError } from '../utils/errors';
import { CreateBookingDto } from '../validation/booking.validation';

function requireUser(req: Request) {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user;
}

function parseIdParam(raw: string | string[]): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) {
    throw new BadRequestError('Invalid booking id');
  }
  return value;
}

export async function createBooking(req: Request, res: Response) {
  const user = requireUser(req);
  const dto = req.body as CreateBookingDto;
  const booking = await bookingService.createBooking(dto, user.sub);
  res.status(201).json(success('Booking created', booking));
}

export async function listBookings(req: Request, res: Response) {
  const user = requireUser(req);
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const patientId = req.query.patientId !== undefined ? Number(req.query.patientId) : undefined;
  const doctorId = req.query.doctorId !== undefined ? Number(req.query.doctorId) : undefined;
  const departmentId = req.query.departmentId !== undefined ? Number(req.query.departmentId) : undefined;
  const appointmentDate = typeof req.query.appointmentDate === 'string' ? req.query.appointmentDate : undefined;
  const bookings = await bookingService.listBookings(
    { id: user.sub, role: user.role },
    { status, patientId, doctorId, departmentId, appointmentDate },
  );
  res.status(200).json(success('Bookings retrieved', bookings));
}

export async function getBooking(req: Request, res: Response) {
  const user = requireUser(req);
  const id = parseIdParam(req.params.id);
  const booking = await bookingService.getBookingById(id, { id: user.sub, role: user.role });
  res.status(200).json(success('Booking retrieved', booking));
}

export async function cancelBooking(req: Request, res: Response) {
  const user = requireUser(req);
  const id = parseIdParam(req.params.id);
  const booking = await bookingService.cancelBooking(id, { id: user.sub, role: user.role });
  res.status(200).json(success('Booking cancelled', booking));
}

export async function checkInBooking(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const booking = await bookingService.checkInBooking(id);
  res.status(200).json(success('Booking checked in', booking));
}

export async function completeBooking(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const booking = await bookingService.completeBooking(id);
  res.status(200).json(success('Booking completed', booking));
}

export async function markNoShow(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const booking = await bookingService.markBookingNoShow(id);
  res.status(200).json(success('Booking marked as no-show', booking));
}
