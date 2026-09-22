import { AppDataSource } from '../config/data-source';
import { User } from '../entities/user.entity';
import { comparePassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';
import { UnauthorizedError } from '../utils/errors';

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

  // A single generic message covers unknown username, wrong password, and
  // inactive accounts, so none of those states are distinguishable to a caller.
  if (!user || !user.isActive) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  const passwordMatches = await comparePassword(password, user.password);
  if (!passwordMatches) {
    throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
  }

  const accessToken = signAccessToken({
    sub: user.id,
    username: user.username,
    role: user.role.name,
  });

  return {
    accessToken,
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
