import { Request, Response } from 'express';
import * as userService from '../services/user.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';
import { CreateUserDto, UpdateUserDto, UpdateUserStatusDto } from '../validation/user.validation';

export async function listUsers(req: Request, res: Response) {
  const roleId = req.query.roleId !== undefined ? Number(req.query.roleId) : undefined;
  const isActive = req.query.isActive !== undefined ? req.query.isActive === 'true' : undefined;
  const page = req.query.page !== undefined ? Number(req.query.page) : undefined;
  const limit = req.query.limit !== undefined ? Number(req.query.limit) : undefined;

  const result = await userService.listUsers({ roleId, isActive, page, limit });
  res.status(200).json(success('Users retrieved', result));
}

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid user id');
  }
  return id;
}

export async function getUser(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const user = await userService.getSafeUserById(id);
  res.status(200).json(success('User retrieved', user));
}

export async function createUser(req: Request, res: Response) {
  const dto = req.body as CreateUserDto;
  const user = await userService.createUser(dto);
  res.status(201).json(success('User created', user));
}

export async function updateUser(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateUserDto;
  const user = await userService.updateUser(id, dto);
  res.status(200).json(success('User updated', user));
}

export async function updateUserStatus(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateUserStatusDto;
  const user = await userService.updateUserStatus(id, dto.isActive);
  res.status(200).json(success('User status updated', user));
}
