import { AppDataSource } from '../config/data-source';
import { Department } from '../entities/department.entity';
import { NotFoundError } from '../utils/errors';
import { CreateDepartmentDto, UpdateDepartmentDto } from '../validation/department.validation';

const departmentRepository = AppDataSource.getRepository(Department);

export async function listDepartments(): Promise<Department[]> {
  return departmentRepository.find({ order: { id: 'ASC' } });
}

export async function getDepartmentById(id: number): Promise<Department> {
  const department = await departmentRepository.findOne({ where: { id } });
  if (!department) {
    throw new NotFoundError('Department not found');
  }
  return department;
}

export async function createDepartment(dto: CreateDepartmentDto): Promise<Department> {
  const department = departmentRepository.create({
    name: dto.name,
    description: dto.description ?? null,
  });
  return departmentRepository.save(department);
}

export async function updateDepartment(id: number, dto: UpdateDepartmentDto): Promise<Department> {
  const department = await getDepartmentById(id);

  if (dto.name !== undefined) department.name = dto.name;
  if (dto.description !== undefined) department.description = dto.description;

  return departmentRepository.save(department);
}
