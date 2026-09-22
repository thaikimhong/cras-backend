import { RequestHandler } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { UnauthorizedError } from '../utils/errors';

const BEARER_PREFIX = 'Bearer ';

/**
 * Verifies the JWT signature/expiry and trusts its payload as-is — no
 * database lookup here by design (see JwtPayload's doc comment in
 * utils/jwt.ts for the role-staleness trade-off this implies).
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith(BEARER_PREFIX)) {
    next(new UnauthorizedError('Missing or invalid authorization header'));
    return;
  }

  const token = header.slice(BEARER_PREFIX.length).trim();

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
};
