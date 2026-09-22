import { Request, Response } from 'express';
import * as timeSlotService from '../services/time-slot.service';
import { success } from '../utils/api-response';
import { BadRequestError, UnauthorizedError } from '../utils/errors';
import { CreateTimeSlotDto, UpdateTimeSlotDto } from '../validation/time-slot.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid time slot id');
  }
  return id;
}

function parseOptionalIntQuery(raw: unknown): number | undefined {
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isInteger(value)) {
    throw new BadRequestError('Invalid numeric query parameter');
  }
  return value;
}

export async function listTimeSlots(req: Request, res: Response) {
  const slots = await timeSlotService.listTimeSlots({
    doctorId: parseOptionalIntQuery(req.query.doctorId),
    roomId: parseOptionalIntQuery(req.query.roomId),
    appointmentDate: typeof req.query.appointmentDate === 'string' ? req.query.appointmentDate : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
    toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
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
