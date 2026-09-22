import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

/**
 * The access token payload. `role` is a snapshot of the user's role at the
 * moment the token was issued (always read fresh from the database in
 * auth.service.login — see there). It is NOT re-checked against the
 * database on every request (see middleware/auth.middleware.ts), so if an
 * admin changes a user's role or deactivates them, any token issued to that
 * user *before* the change keeps working with the OLD role until it
 * expires (JWT_EXPIRES_IN). This is a deliberate trade-off for this project:
 * no revocation list, no refresh tokens, no per-request DB lookup. Newly
 * issued tokens always reflect the current database role, and GET /auth/me
 * always re-reads the database, so the authoritative user state is never
 * more than one login (or one /auth/me call) away.
 */
export interface JwtPayload {
  sub: number;
  username: string;
  role: string;
}

export function signAccessToken(payload: JwtPayload): string {
  const options: SignOptions = { expiresIn: env.jwt.expiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.jwt.secret, options);
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwt.secret) as unknown as JwtPayload;
}
