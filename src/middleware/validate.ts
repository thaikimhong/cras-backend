import { RequestHandler } from 'express';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BadRequestError } from '../utils/errors';

export function validateBody<T extends object>(dtoClass: new () => T): RequestHandler {
  return (req, _res, next) => {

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
