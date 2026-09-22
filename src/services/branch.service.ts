import { AppDataSource } from '../config/data-source';
import { Branch } from '../entities/branch.entity';
import { NotFoundError } from '../utils/errors';
import { CreateBranchDto, UpdateBranchDto } from '../validation/branch.validation';

const branchRepository = AppDataSource.getRepository(Branch);

export async function listBranches(): Promise<Branch[]> {
  return branchRepository.find({ order: { id: 'ASC' } });
}

export async function getBranchById(id: number): Promise<Branch> {
  const branch = await branchRepository.findOne({ where: { id } });
  if (!branch) {
    throw new NotFoundError('Branch not found');
  }
  return branch;
}

export async function createBranch(dto: CreateBranchDto): Promise<Branch> {
  const branch = branchRepository.create({
    name: dto.name,
    logo: dto.logo ?? null,
    phone: dto.phone ?? null,
    address: dto.address ?? null,
    description: dto.description ?? null,
  });
  return branchRepository.save(branch);
}

export async function updateBranch(id: number, dto: UpdateBranchDto): Promise<Branch> {
  const branch = await getBranchById(id);

  if (dto.name !== undefined) branch.name = dto.name;
  if (dto.logo !== undefined) branch.logo = dto.logo;
  if (dto.phone !== undefined) branch.phone = dto.phone;
  if (dto.address !== undefined) branch.address = dto.address;
  if (dto.description !== undefined) branch.description = dto.description;

  return branchRepository.save(branch);
}
