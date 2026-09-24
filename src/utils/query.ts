import { BadRequestError } from './errors';

export function optionalIntQuery(raw: unknown, name: string): number | undefined {
  if (raw === undefined) return undefined;
  const value = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
  if (!Number.isInteger(value)) {
    throw new BadRequestError(`${name} must be an integer`);
  }
  return value;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isCalendarDate(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !DATE_PATTERN.test(raw)) return false;
  const date = new Date(`${raw}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === raw;
}

export function optionalDateQuery(raw: unknown, name: string): string | undefined {
  if (raw === undefined) return undefined;
  if (!isCalendarDate(raw)) {
    throw new BadRequestError(`${name} must be a valid date in YYYY-MM-DD format`);
  }
  return raw;
}

export function optionalEnumQuery<T extends string>(raw: unknown, name: string, allowed: readonly T[]): T | undefined {
  if (raw === undefined) return undefined;
  if (typeof raw !== 'string' || !(allowed as readonly string[]).includes(raw)) {
    throw new BadRequestError(`${name} must be one of: ${allowed.join(', ')}`);
  }
  return raw as T;
}

export function optionalBooleanQuery(raw: unknown, name: string): boolean | undefined {
  if (raw === undefined) return undefined;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new BadRequestError(`${name} must be true or false`);
}
