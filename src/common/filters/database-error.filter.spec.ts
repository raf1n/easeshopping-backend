import { ConflictException } from '@nestjs/common';
import { toHttpError } from './database-error.filter';

describe('toHttpError', () => {
  it.each(['23505', '23503'])('turns PostgreSQL error %s into a conflict', (code) => {
    expect(toHttpError({ driverError: { code, detail: 'Key (email)=(a@example.com)' } })).toBeInstanceOf(
      ConflictException,
    );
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
