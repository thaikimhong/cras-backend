import { Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { Branch } from '../entities/branch.entity';
import { Department } from '../entities/department.entity';
import { hashPassword } from '../utils/password';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { CreateDoctorDto, UpdateDoctorDto } from '../validation/doctor.validation';

const DOCTOR_ROLE_NAME = 'doctor';

const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
const branchRepository = AppDataSource.getRepository(Branch);
const departmentRepository = AppDataSource.getRepository(Department);

export interface SafeDoctor {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  tel: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  specialization: string | null;
  isActive: boolean;
  branch: { id: number; name: string };
  department: { id: number; name: string };
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function toSafeDoctor(user: User): SafeDoctor {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    tel: user.tel,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    specialization: user.specialization,
    isActive: user.isActive,
    // Non-null by the doctor business rule: every persisted doctor has both.
    branch: { id: user.branch!.id, name: user.branch!.name },
    department: { id: user.department!.id, name: user.department!.name },
    description: user.description,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * The client never supplies a role for doctor endpoints — this always
 * resolves the one true "doctor" role from the database, so a doctor can
 * never accidentally (or maliciously) be created as an admin/receptionist.
 */
async function resolveDoctorRole(): Promise<Role> {
  const role = await roleRepository.findOne({ where: { name: DOCTOR_ROLE_NAME } });
  if (!role) {
    // Defensive only: the doctor role is part of the seed data and is
    // expected to always exist. If it doesn't, the deployment is broken.
    throw new Error('The "doctor" role is not configured in the database');
  }
  return role;
}

async function assertBranchExists(repo: Repository<Branch>, branchId: number): Promise<void> {
  const exists = await repo.exists({ where: { id: branchId } });
  if (!exists) {
    throw new NotFoundError('Branch not found');
  }
}

async function assertDepartmentExists(repo: Repository<Department>, departmentId: number): Promise<void> {
  const exists = await repo.exists({ where: { id: departmentId } });
  if (!exists) {
    throw new NotFoundError('Department not found');
  }
}

export async function listDoctors(): Promise<SafeDoctor[]> {
  const doctorRole = await resolveDoctorRole();
  const doctors = await userRepository.find({
    where: { roleId: doctorRole.id },
    relations: { branch: true, department: true },
    order: { id: 'ASC' },
  });
  return doctors.map(toSafeDoctor);
}

async function getDoctorEntityById(id: number): Promise<User> {
  const doctorRole = await resolveDoctorRole();
  const user = await userRepository.findOne({
    where: { id, roleId: doctorRole.id },
    relations: { branch: true, department: true },
  });
  if (!user) {
    // A non-doctor id (or a nonexistent id) is reported identically as 404 —
    // /doctors/:id must never leak the existence of non-doctor users.
    throw new NotFoundError('Doctor not found');
  }
  return user;
}

export async function getDoctorById(id: number): Promise<SafeDoctor> {
  return toSafeDoctor(await getDoctorEntityById(id));
}

export async function createDoctor(dto: CreateDoctorDto): Promise<SafeDoctor> {
  const existing = await userRepository.findOne({ where: { username: dto.username } });
  if (existing) {
    throw new ConflictError('Username is already taken');
  }

  const doctorRole = await resolveDoctorRole();
  await assertBranchExists(branchRepository, dto.branchId);
  await assertDepartmentExists(departmentRepository, dto.departmentId);

  const user = userRepository.create({
    username: dto.username,
    password: await hashPassword(dto.password),
    fullName: dto.fullName,
    email: dto.email ?? null,
    tel: dto.tel ?? null,
    gender: dto.gender ?? null,
    dateOfBirth: dto.dateOfBirth ?? null,
    specialization: dto.specialization ?? null,
    roleId: doctorRole.id,
    branchId: dto.branchId,
    departmentId: dto.departmentId,
    description: dto.description ?? null,
  });

  const saved = await userRepository.save(user);
  return getDoctorById(saved.id);
}

export async function updateDoctor(id: number, dto: UpdateDoctorDto): Promise<SafeDoctor> {
  if (dto.branchId === null) {
    throw new BadRequestError('branchId is required for a doctor and cannot be removed');
  }
  if (dto.departmentId === null) {
    throw new BadRequestError('departmentId is required for a doctor and cannot be removed');
  }

  const doctorRole = await resolveDoctorRole();

  // Deliberately not loading the branch/department relations here: TypeORM
  // derives the FK from an attached relation object on save() when one is
  // loaded, which would silently clobber a scalar-only reassignment (the
  // exact bug fixed in user.service.ts during the Phase 3 hardening pass).
  // roleId is never touched by this endpoint, so no equivalent risk there.
  const user = await userRepository.findOne({ where: { id, roleId: doctorRole.id } });
  if (!user) {
    throw new NotFoundError('Doctor not found');
  }

  if (dto.branchId !== undefined) {
    await assertBranchExists(branchRepository, dto.branchId);
  }
  if (dto.departmentId !== undefined) {
    await assertDepartmentExists(departmentRepository, dto.departmentId);
  }

  if (dto.fullName !== undefined) user.fullName = dto.fullName;
  if (dto.email !== undefined) user.email = dto.email;
  if (dto.tel !== undefined) user.tel = dto.tel;
  if (dto.gender !== undefined) user.gender = dto.gender;
  if (dto.dateOfBirth !== undefined) user.dateOfBirth = dto.dateOfBirth;
  if (dto.specialization !== undefined) user.specialization = dto.specialization;
  if (dto.description !== undefined) user.description = dto.description;
  if (dto.branchId !== undefined) user.branchId = dto.branchId;
  if (dto.departmentId !== undefined) user.departmentId = dto.departmentId;

  await userRepository.save(user);
  return getDoctorById(id);
}

export async function updateDoctorStatus(id: number, isActive: boolean): Promise<SafeDoctor> {
  const doctorRole = await resolveDoctorRole();
  const user = await userRepository.findOne({ where: { id, roleId: doctorRole.id } });
  if (!user) {
    throw new NotFoundError('Doctor not found');
  }

  // Deliberately does nothing else: no slot blocking, no schedule changes,
  // no booking cancellation. Those are later-phase business processes.
  user.isActive = isActive;
  await userRepository.save(user);
  return getDoctorById(id);
}
