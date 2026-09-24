import { Request, Response } from 'express';
import * as roomService from '../services/room.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';
import { optionalIntQuery } from '../utils/query';
import { CreateRoomDto, UpdateRoomDto } from '../validation/room.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid room id');
  }
  return id;
}

export async function listRooms(req: Request, res: Response) {
  const rooms = await roomService.listRooms({ branchId: optionalIntQuery(req.query.branchId, 'branchId') });
  res.status(200).json(success('Rooms retrieved', rooms));
}

export async function getRoom(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const room = await roomService.getRoomById(id);
  res.status(200).json(success('Room retrieved', room));
}

export async function createRoom(req: Request, res: Response) {
  const dto = req.body as CreateRoomDto;
  const room = await roomService.createRoom(dto);
  res.status(201).json(success('Room created', room));
}

export async function updateRoom(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateRoomDto;
  const room = await roomService.updateRoom(id, dto);
  res.status(200).json(success('Room updated', room));
}
