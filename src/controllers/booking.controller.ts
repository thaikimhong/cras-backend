import { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import { success } from '../utils/api-response';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../utils/errors';
import { CreateBookingDto } from '../validation/booking.validation';
import { optionalDateQuery, optionalEnumQuery, optionalIntQuery } from '../utils/query';
import { BOOKING_STATUSES } from '../entities/booking.entity';

const BOOKING_CREATOR_ROLES = ['patient', 'admin', 'receptionist'];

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
  const dto = req.body as CreateBookingDto;
  // No account required to book: an anonymous request creates a booking for
  // a guest (see CreateBookingDto's guestName/guestPhone). A signed-in
  // caller must still be a patient (booking for themselves) or staff
  // (booking on behalf of a patient) — authorizeRoles can't enforce this
  // here since it would also reject the anonymous case.
  let requester: bookingService.Requester | null = null;
  if (req.user) {
    if (!BOOKING_CREATOR_ROLES.includes(req.user.role)) {
      throw new ForbiddenError('You do not have permission to perform this action');
    }
    requester = { id: req.user.sub, role: req.user.role };
  }
  const booking = await bookingService.createBooking(dto, requester);
  res.status(201).json(success('Booking created', booking));
}

export async function listBookings(req: Request, res: Response) {
  const user = requireUser(req);
  const bookings = await bookingService.listBookings(
    { id: user.sub, role: user.role },
    {
      status: optionalEnumQuery(req.query.status, 'status', BOOKING_STATUSES),
      patientId: optionalIntQuery(req.query.patientId, 'patientId'),
      doctorId: optionalIntQuery(req.query.doctorId, 'doctorId'),
      departmentId: optionalIntQuery(req.query.departmentId, 'departmentId'),
      appointmentDate: optionalDateQuery(req.query.appointmentDate, 'appointmentDate'),
    },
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
