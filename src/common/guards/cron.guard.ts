import { timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';

/** Lets in only the hosting's scheduler, which sends `CRON_SECRET` as a bearer token. */
@Injectable()
export class CronGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const secret = this.config.get('CRON_SECRET', { infer: true });
    const { authorization = '' } = context
      .switchToHttp()
      .getRequest<{ headers: { authorization?: string } }>().headers;
    if (!secret || !isSame(authorization, `Bearer ${secret}`)) throw new UnauthorizedException();
    return true;
  }
}

/** Takes equally long wherever the texts differ, so that the secret cannot be guessed letter by letter. */
function isSame(received: string, expected: string): boolean {
  const [a, b] = [Buffer.from(received), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}
