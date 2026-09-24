import { Request, Response } from 'express';
import * as timeSlotService from '../services/time-slot.service';
import { success } from '../utils/api-response';
import { BadRequestError, UnauthorizedError } from '../utils/errors';
import { optionalDateQuery, optionalEnumQuery, optionalIntQuery } from '../utils/query';
import { TIME_SLOT_STATUSES } from '../entities/time-slot.entity';
import { CreateTimeSlotDto, UpdateTimeSlotDto } from '../validation/time-slot.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid time slot id');
  }
  return id;
}

export async function listTimeSlots(req: Request, res: Response) {
  const slots = await timeSlotService.listTimeSlots({
    doctorId: optionalIntQuery(req.query.doctorId, 'doctorId'),
    roomId: optionalIntQuery(req.query.roomId, 'roomId'),
    appointmentDate: optionalDateQuery(req.query.appointmentDate, 'appointmentDate'),
    status: optionalEnumQuery(req.query.status, 'status', TIME_SLOT_STATUSES),
    fromDate: optionalDateQuery(req.query.fromDate, 'fromDate'),
    toDate: optionalDateQuery(req.query.toDate, 'toDate'),
  });
  res.status(200).json(success('Time slots retrieved', slots));
}

export async function getTimeSlot(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const slot = await timeSlotService.getTimeSlotById(id);
  res.status(200).json(success('Time slot retrieved', slot));
}

export async function createTimeSlot(req: Request, res: Response) {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  const dto = req.body as CreateTimeSlotDto;
  const slot = await timeSlotService.createTimeSlot(dto, req.user.sub);
  res.status(201).json(success('Time slot created', slot));
}

export async function updateTimeSlot(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateTimeSlotDto;
  const slot = await timeSlotService.updateTimeSlot(id, dto);
  res.status(200).json(success('Time slot updated', slot));
}

export async function deleteTimeSlot(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  await timeSlotService.deleteTimeSlot(id);
  res.status(200).json(success('Time slot deleted'));
}
