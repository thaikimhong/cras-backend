import { Request, Response } from 'express';
import * as branchService from '../services/branch.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';
import { CreateBranchDto, UpdateBranchDto } from '../validation/branch.validation';

function parseIdParam(raw: string | string[]): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError('Invalid branch id');
  }
  return id;
}

export async function listBranches(_req: Request, res: Response) {
  const branches = await branchService.listBranches();
  res.status(200).json(success('Branches retrieved', branches));
}

export async function getBranch(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const branch = await branchService.getBranchById(id);
  res.status(200).json(success('Branch retrieved', branch));
}

export async function createBranch(req: Request, res: Response) {
  const dto = req.body as CreateBranchDto;
  const branch = await branchService.createBranch(dto);
  res.status(201).json(success('Branch created', branch));
}

export async function updateBranch(req: Request, res: Response) {
  const id = parseIdParam(req.params.id);
  const dto = req.body as UpdateBranchDto;
  const branch = await branchService.updateBranch(id, dto);
  res.status(200).json(success('Branch updated', branch));
}
