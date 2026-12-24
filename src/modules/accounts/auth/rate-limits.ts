import { hours, minutes, normalizeIp, Throttle, type ThrottlerModuleOptions } from '@nestjs/throttler';

type RequestWithEmail = { ip?: string; body?: { email?: unknown } };

/** Runs before validation, so the email can be anything. */
const emailOf = ({ body }: RequestWithEmail) =>
  typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

/** Requests are counted per visitor, and also per email address where the body has one. */
export const rateLimits: ThrottlerModuleOptions = [
  { name: 'visitor', ttl: minutes(15), limit: 30 },
  {
    name: 'account',
    ttl: minutes(15),
    limit: 5,
    skipIf: (context) => !emailOf(context.switchToHttp().getRequest()),
    getTracker: (request: RequestWithEmail) => `${emailOf(request)}|${normalizeIp(request.ip)}`,
  },
];

/** For routes that send an email. Counts per address from anywhere, so nobody can flood an inbox. */
export const LimitEmails = () =>
  Throttle({
    visitor: { ttl: hours(1), limit: 20 },
    account: { ttl: minutes(15), limit: 3, getTracker: emailOf },
  });

/** Every open tab renews its session a few times an hour, and one office can share an address. */
export const LimitRefreshes = () => Throttle({ visitor: { ttl: minutes(15), limit: 300 } });
