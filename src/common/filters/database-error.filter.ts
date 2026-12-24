import { Catch, ConflictException, type ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/** Turns database conflicts into 409 responses without revealing database details. */
export function toHttpError(error: unknown): unknown {
  const code = (error as { driverError?: { code?: string } })?.driverError?.code;
  if (code === UNIQUE_VIOLATION) return new ConflictException('This record already exists');
  if (code === FOREIGN_KEY_VIOLATION) {
    return new ConflictException('This record is linked to another record or refers to one that is missing');
  }
  return error;
}

@Catch()
export class DatabaseErrorFilter extends BaseExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    super.catch(toHttpError(error), host);
  }
}
