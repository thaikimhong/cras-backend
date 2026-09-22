import { Request, Response } from 'express';
import * as departmentService from '../services/department.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';
import { CreateDepartmentDto, UpdateDepartmentDto } from '../validation/department.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid department id');
  }
  return id;
}

export async function listDepartments(_req: Request, res: Response) {
  const departments = await departmentService.listDepartments();
  res.status(200).json(success('Departments retrieved', departments));
}

export async function getDepartment(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const department = await departmentService.getDepartmentById(id);
  res.status(200).json(success('Department retrieved', department));
}

export async function createDepartment(req: Request, res: Response) {
  const dto = req.body as CreateDepartmentDto;
  const department = await departmentService.createDepartment(dto);
  res.status(201).json(success('Department created', department));
}

export async function updateDepartment(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateDepartmentDto;
  const department = await departmentService.updateDepartment(id, dto);
  res.status(200).json(success('Department updated', department));
}
