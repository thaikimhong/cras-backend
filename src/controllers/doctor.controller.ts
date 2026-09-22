import { Request, Response } from 'express';
import * as doctorService from '../services/doctor.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';
import { CreateDoctorDto, UpdateDoctorDto, UpdateDoctorStatusDto } from '../validation/doctor.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid doctor id');
  }
  return id;
}

export async function listDoctors(_req: Request, res: Response) {
  const doctors = await doctorService.listDoctors();
  res.status(200).json(success('Doctors retrieved', doctors));
}

export async function getDoctor(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const doctor = await doctorService.getDoctorById(id);
  res.status(200).json(success('Doctor retrieved', doctor));
}

export async function createDoctor(req: Request, res: Response) {
  const dto = req.body as CreateDoctorDto;
  const doctor = await doctorService.createDoctor(dto);
  res.status(201).json(success('Doctor created', doctor));
}

export async function updateDoctor(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateDoctorDto;
  const doctor = await doctorService.updateDoctor(id, dto);
  res.status(200).json(success('Doctor updated', doctor));
}

export async function updateDoctorStatus(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateDoctorStatusDto;
  const doctor = await doctorService.updateDoctorStatus(id, dto.isActive);
  res.status(200).json(success('Doctor status updated', doctor));
}
