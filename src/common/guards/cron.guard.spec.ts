import type { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CronGuard } from './cron.guard';

const SECRET = 'a-secret-for-scheduled-jobs';

const canActivate = (secret: string | undefined, authorization?: string) => {
  const context = {
    switchToHttp: () => ({ getRequest: () => ({ headers: { authorization } }) }),
  } as unknown as ExecutionContext;
  return new CronGuard(new ConfigService({ CRON_SECRET: secret })).canActivate(context);
};

describe('CronGuard', () => {
  it('lets the scheduler in', () => {
    expect(canActivate(SECRET, `Bearer ${SECRET}`)).toBe(true);
  });

  it.each([undefined, '', SECRET, 'Bearer ', 'Bearer another-secret-for-the-jobs'])(
    'refuses the authorization %p',
    (authorization) => {
      expect(() => canActivate(SECRET, authorization)).toThrow('Unauthorized');
    },
  );

  it('refuses everyone while no secret is set', () => {
    expect(() => canActivate(undefined, 'Bearer undefined')).toThrow('Unauthorized');
    expect(() => canActivate(undefined, 'Bearer ')).toThrow('Unauthorized');
  });
});
