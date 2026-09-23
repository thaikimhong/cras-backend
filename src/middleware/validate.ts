import { RequestHandler } from 'express';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BadRequestError } from '../utils/errors';

export function validateBody<T extends object>(dtoClass: new () => T): RequestHandler {
  return (req, _res, next) => {
    // A request with no body and no `Content-Type: application/json` header
    // leaves req.body as `undefined` (express.json() only parses when that
    // header is present) — pass that straight into class-validator and it
    // throws instead of failing validation cleanly. Treat "no body" as "{}".
    const instance = plainToInstance(dtoClass, req.body ?? {}, { excludeExtraneousValues: false });

    validate(instance, { whitelist: true, forbidNonWhitelisted: true })
      .then((errors) => {
        if (errors.length > 0) {
          const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
          next(new BadRequestError(messages.join('; ') || 'Validation failed'));
          return;
        }
        req.body = instance;
        next();
      })
      .catch(next);
  };
}
