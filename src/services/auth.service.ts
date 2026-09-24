import { QueryFailedError } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { comparePassword, hashPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors';
import { RegisterDto } from '../validation/auth.validation';

const userRepository = AppDataSource.getRepository(User);

export interface LoginResult {
  accessToken: string;
  user: {
    id: number;
    username: string;
    fullName: string;
    role: { id: number; name: string };
    branchId: number | null;
    departmentId: number | null;
  };
}

const INVALID_CREDENTIALS_MESSAGE = 'Invalid username or password';

export async function login(username: string, password: string): Promise<LoginResult> {
  const user = await userRepository.findOne({
    where: { username },
    relations: { role: true },
  });

  if (!user || !user.isActive) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  const passwordMatches = await comparePassword(password, user.password);
  if (!passwordMatches) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  return toLoginResult(user);
}

function toLoginResult(user: User): LoginResult {
  return {
    accessToken: signAccessToken({ sub: user.id, username: user.username, role: user.role.name }),
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: { id: user.role.id, name: user.role.name },
      branchId: user.branchId,
      departmentId: user.departmentId,
    },
  };
}

function translateDuplicateUsernameError(error: unknown): never {
  const isDuplicateKey =
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === 'ER_DUP_ENTRY';
  if (isDuplicateKey) {
    throw new ConflictError('Username is already taken');
  }
  throw error;
}

/**
 * Self-registers a patient account. A phone number that already belongs to
 * an unclaimed guest-booking record (see findOrCreateGuestPatient) is
 * "claimed" — real credentials are attached to that same row so past guest
 * bookings stay attached to the new account, instead of creating a
 * duplicate patient.
 */
export async function register(dto: RegisterDto): Promise<LoginResult> {
  return AppDataSource.transaction(async (manager) => {
    const userRepo = manager.getRepository(User);

    if (await userRepo.exists({ where: { username: dto.username } })) {
      throw new ConflictError('Username is already taken');
    }

    // Locked so a second concurrent register() for the same phone blocks
    // until this one commits, instead of both reading isGuest=true and
    // racing to overwrite each other's credentials on the same row.
    const existingByTel = await userRepo.findOne({
      where: { tel: dto.tel },
      relations: { role: true },
      lock: { mode: 'pessimistic_write' },
    });

    try {
      if (existingByTel) {
        if (existingByTel.role.name !== 'patient' || !existingByTel.isGuest) {
          throw new ConflictError('This phone number is already registered. Please sign in instead.');
        }
        existingByTel.username = dto.username;
        existingByTel.password = await hashPassword(dto.password);
        existingByTel.fullName = dto.fullName;
        existingByTel.email = dto.email ?? existingByTel.email;
        existingByTel.isGuest = false;
        const saved = await userRepo.save(existingByTel);
        return toLoginResult(saved);
      }

      const patientRole = await manager.getRepository(Role).findOne({ where: { name: 'patient' } });
      if (!patientRole) {
        throw new BadRequestError('Patient role is not configured');
      }

      const created = userRepo.create({
        username: dto.username,
        password: await hashPassword(dto.password),
        fullName: dto.fullName,
        tel: dto.tel,
        email: dto.email ?? null,
        roleId: patientRole.id,
        isActive: true,
        isGuest: false,
      });
      const saved = await userRepo.save(created);
      saved.role = patientRole;
      return toLoginResult(saved);
    } catch (error) {
      translateDuplicateUsernameError(error);
    }
  });
}
