import { BadRequestException, ConflictException } from '@nestjs/common';
import { toHttpError } from './database-error.filter';

describe('toHttpError', () => {
  it.each(['23505', '23503', '40P01', '40001'])('turns PostgreSQL error %s into a conflict', (code) => {
    expect(toHttpError({ driverError: { code, detail: 'Key (email)=(a@example.com)' } })).toBeInstanceOf(
      ConflictException,
    );
  });

  it.each([
    ['a missing required value', '23502'],
    ['a value that breaks a rule', '23514'],
    ['a number out of range', '22003'],
    ['an invalid date', '22007'],
    ['a zero byte in text', '22021'],
  ])('turns %s into a bad request', (_reason, code) => {
    expect(toHttpError({ driverError: { code } })).toBeInstanceOf(BadRequestException);
  });

  it('does not reveal database details', () => {
    const error = toHttpError({ driverError: { code: '23505', detail: 'Key (email)=(a@example.com)' } });
    expect(JSON.stringify((error as ConflictException).getResponse())).not.toContain('a@example.com');
  });

  it('leaves other errors alone', () => {
    const error = new Error('boom');
    expect(toHttpError(error)).toBe(error);
  });
});
