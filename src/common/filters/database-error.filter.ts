import {
  BadRequestException,
  Catch,
  ConflictException,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { EntityNotFoundError } from 'typeorm';

const NOT_NULL_VIOLATION = '23502';
const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';

/** Turns missing records into 404, missing values into 400 and conflicts into 409, without revealing database details. */
export function toHttpError(error: unknown): unknown {
  if (error instanceof EntityNotFoundError) return new NotFoundException('Record not found');

  const code = (error as { driverError?: { code?: string } })?.driverError?.code;
  if (code === NOT_NULL_VIOLATION) return new BadRequestException('A required value is missing');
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
