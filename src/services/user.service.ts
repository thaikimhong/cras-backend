import { EntityManager, Repository } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { Branch } from '../entities/branch.entity';
import { Department } from '../entities/department.entity';
import { hashPassword } from '../utils/password';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { CreateUserDto, UpdateUserDto } from '../validation/user.validation';

const ADMIN_ROLE_NAME = 'admin';
const LAST_ADMIN_MESSAGE = 'Cannot remove or deactivate the last active administrator.';

const userRepository = AppDataSource.getRepository(User);
const roleRepository = AppDataSource.getRepository(Role);
const branchRepository = AppDataSource.getRepository(Branch);
const departmentRepository = AppDataSource.getRepository(Department);

export interface SafeUser {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  tel: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  specialization: string | null;
  isActive: boolean;
  role: { id: number; name: string };
  branch: { id: number; name: string } | null;
  department: { id: number; name: string } | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toSafeUser(user: User): SafeUser {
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
    role: { id: user.role.id, name: user.role.name },
    branch: user.branch ? { id: user.branch.id, name: user.branch.name } : null,
    department: user.department ? { id: user.department.id, name: user.department.name } : null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * Enforces the CRAS role/branch/department business rules (application-level,
 * not database CHECK constraints, per spec). Always call this with the
 * TARGET role of the update, never the user's current/old role.
 */
function assertRoleAssignment(
  roleName: string,
  branchId: number | null | undefined,
  departmentId: number | null | undefined,
): void {
  const branch = branchId ?? null;
  const department = departmentId ?? null;

  switch (roleName) {
    case 'patient':
      if (branch !== null || department !== null) {
        throw new BadRequestError('Patients must not have a branch or department assigned');
      }
      break;
    case 'doctor':
      if (branch === null || department === null) {
        throw new BadRequestError('Doctors require both a branch and a department');
      }
      break;
    case 'receptionist':
      if (branch === null) {
        throw new BadRequestError('Receptionists require a branch');
      }
      if (department !== null) {
        throw new BadRequestError('Receptionists must not have a department assigned');
      }
      break;
    case ADMIN_ROLE_NAME:
      if (branch !== null || department !== null) {
        throw new BadRequestError('Admin users must not have a branch or department assigned');
      }
      break;
    default:
      throw new BadRequestError(`Unknown role: ${roleName}`);
  }
}

async function resolveRole(repo: Repository<Role>, roleId: number): Promise<Role> {
  const role = await repo.findOne({ where: { id: roleId } });
  if (!role) {
    throw new BadRequestError('Invalid roleId');
  }
  return role;
}

async function assertBranchExists(repo: Repository<Branch>, branchId: number): Promise<void> {
  const exists = await repo.exists({ where: { id: branchId } });
  if (!exists) {
    throw new BadRequestError('Invalid branchId');
  }
}

async function assertDepartmentExists(repo: Repository<Department>, departmentId: number): Promise<void> {
  const exists = await repo.exists({ where: { id: departmentId } });
  if (!exists) {
    throw new BadRequestError('Invalid departmentId');
  }
}

/**
 * Locks every currently active admin row (`SELECT ... FOR UPDATE`) and
 * returns how many there are. Locking the whole set — not just "the other
 * admins" — is what makes this race-safe: if two requests concurrently try
 * to demote/deactivate two different admins out of the same set of two,
 * both queries overlap on both rows, so the second request blocks until the
 * first commits, then re-reads the post-commit state and correctly sees
 * only one admin left.
 */
async function countActiveAdminsForUpdate(manager: EntityManager, adminRoleId: number): Promise<number> {
  const rows = await manager
    .createQueryBuilder(User, 'u')
    .setLock('pessimistic_write')
    .where('u.roleId = :adminRoleId', { adminRoleId })
    .andWhere('u.isActive = :active', { active: true })
    .getMany();
  return rows.length;
}

/**
 * Call when a user who is currently an active admin is about to lose that
 * status (deactivated, or role changed away from admin). Throws 409 if they
 * are the last one.
 */
async function assertNotLastActiveAdmin(manager: EntityManager, adminRoleId: number): Promise<void> {
  const activeAdminCount = await countActiveAdminsForUpdate(manager, adminRoleId);
  if (activeAdminCount <= 1) {
    throw new ConflictError(LAST_ADMIN_MESSAGE);
  }
}

export interface ListUsersQuery {
  roleId?: number;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface ListUsersResult {
  data: SafeUser[];
  total: number;
  page: number;
  limit: number;
}

export async function listUsers(query: ListUsersQuery): Promise<ListUsersResult> {
  const page = query.page && query.page > 0 ? query.page : 1;
  const limit = query.limit && query.limit > 0 ? Math.min(query.limit, 100) : 20;

  const where: Record<string, unknown> = {};
  if (query.roleId !== undefined) where.roleId = query.roleId;
  if (query.isActive !== undefined) where.isActive = query.isActive;

  const [users, total] = await userRepository.findAndCount({
    where,
    relations: { role: true, branch: true, department: true },
    order: { id: 'ASC' },
    skip: (page - 1) * limit,
    take: limit,
  });

  return { data: users.map(toSafeUser), total, page, limit };
}

export async function getUserById(id: number): Promise<User> {
  const user = await userRepository.findOne({
    where: { id },
    relations: { role: true, branch: true, department: true },
  });
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return user;
}

export async function getSafeUserById(id: number): Promise<SafeUser> {
  return toSafeUser(await getUserById(id));
}

export async function createUser(dto: CreateUserDto): Promise<SafeUser> {
  const existing = await userRepository.findOne({ where: { username: dto.username } });
  if (existing) {
    throw new ConflictError('Username is already taken');
  }

  const role = await resolveRole(roleRepository, dto.roleId);
  const branchId = dto.branchId ?? null;
  const departmentId = dto.departmentId ?? null;

  assertRoleAssignment(role.name, branchId, departmentId);
  if (branchId !== null) await assertBranchExists(branchRepository, branchId);
  if (departmentId !== null) await assertDepartmentExists(departmentRepository, departmentId);

  const user = userRepository.create({
    username: dto.username,
    password: await hashPassword(dto.password),
    fullName: dto.fullName,
    email: dto.email ?? null,
    tel: dto.tel ?? null,
    gender: dto.gender ?? null,
    dateOfBirth: dto.dateOfBirth ?? null,
    specialization: dto.specialization ?? null,
    roleId: role.id,
    branchId,
    departmentId,
    description: dto.description ?? null,
  });

  const saved = await userRepository.save(user);
  return getSafeUserById(saved.id);
}

export async function updateUser(id: number, dto: UpdateUserDto): Promise<SafeUser> {
  return AppDataSource.transaction(async (manager) => {
    const userRepo = manager.getRepository(User);
    const roleRepo = manager.getRepository(Role);
    const branchRepo = manager.getRepository(Branch);
    const departmentRepo = manager.getRepository(Department);

    const user = await userRepo.findOne({ where: { id }, relations: { role: true } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const nextBranchId = dto.branchId !== undefined ? dto.branchId : user.branchId;
    const nextDepartmentId = dto.departmentId !== undefined ? dto.departmentId : user.departmentId;

    // Always validate against the TARGET role, never the user's current role.
    const targetRole = dto.roleId !== undefined ? await resolveRole(roleRepo, dto.roleId) : user.role;
    assertRoleAssignment(targetRole.name, nextBranchId, nextDepartmentId);
    if (nextBranchId !== null && nextBranchId !== undefined) {
      await assertBranchExists(branchRepo, nextBranchId);
    }
    if (nextDepartmentId !== null && nextDepartmentId !== undefined) {
      await assertDepartmentExists(departmentRepo, nextDepartmentId);
    }

    const isCurrentlyActiveAdmin = user.role.name === ADMIN_ROLE_NAME && user.isActive;
    const wouldLoseAdminRole = isCurrentlyActiveAdmin && targetRole.name !== ADMIN_ROLE_NAME;
    if (wouldLoseAdminRole) {
      await assertNotLastActiveAdmin(manager, user.roleId);
    }

    if (dto.fullName !== undefined) user.fullName = dto.fullName;
    if (dto.email !== undefined) user.email = dto.email;
    if (dto.tel !== undefined) user.tel = dto.tel;
    if (dto.gender !== undefined) user.gender = dto.gender;
    if (dto.dateOfBirth !== undefined) user.dateOfBirth = dto.dateOfBirth;
    if (dto.specialization !== undefined) user.specialization = dto.specialization;
    if (dto.description !== undefined) user.description = dto.description;
    if (dto.password !== undefined) user.password = await hashPassword(dto.password);

    // IMPORTANT: `user.role` was eagerly loaded above (relations: { role: true }).
    // TypeORM's save() derives the roleId FK from the attached `role` relation
    // object when one is loaded, which would silently overwrite a scalar-only
    // `user.roleId` assignment with the stale old role. Both must be set together.
    user.role = targetRole;
    user.roleId = targetRole.id;
    user.branchId = nextBranchId ?? null;
    user.departmentId = nextDepartmentId ?? null;

    await userRepo.save(user);

    const refreshed = await userRepo.findOne({
      where: { id },
      relations: { role: true, branch: true, department: true },
    });
    return toSafeUser(refreshed as User);
  });
}

export async function updateUserStatus(id: number, isActive: boolean): Promise<SafeUser> {
  return AppDataSource.transaction(async (manager) => {
    const userRepo = manager.getRepository(User);

    const user = await userRepo.findOne({ where: { id }, relations: { role: true } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const isCurrentlyActiveAdmin = user.role.name === ADMIN_ROLE_NAME && user.isActive;
    const wouldDeactivateAdmin = isCurrentlyActiveAdmin && !isActive;
    if (wouldDeactivateAdmin) {
      await assertNotLastActiveAdmin(manager, user.roleId);
    }

    user.isActive = isActive;
    await userRepo.save(user);

    const refreshed = await userRepo.findOne({
      where: { id },
      relations: { role: true, branch: true, department: true },
    });
    return toSafeUser(refreshed as User);
  });
}
