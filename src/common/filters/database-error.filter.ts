import {
  BadRequestException,
  Catch,
  ConflictException,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { EntityNotFoundError } from 'typeorm';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/** Two requests changed the same records at once, and PostgreSQL stopped this one. */
const INTERRUPTED = ['40001', '40P01'];

/** A missing value, a value that breaks a rule, and class 22: values the database cannot store. */
const INVALID_VALUE = /^(23502|23514|22...)$/;

/** Turns missing records into 404, invalid values into 400 and conflicts into 409, without revealing database details. */
export function toHttpError(error: unknown): unknown {
  if (error instanceof EntityNotFoundError) return new NotFoundException('Record not found');

  const code = (error as { driverError?: { code?: string } })?.driverError?.code;
  if (INVALID_VALUE.test(code)) return new BadRequestException('A value is missing or not possible');
  if (INTERRUPTED.includes(code)) return new ConflictException('Someone else changed this. Try again');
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
