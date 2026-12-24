import { JwtService } from '@nestjs/jwt';
import type { NestNodeApplication } from '@nestjs/platform-node';
import type { User } from '../../src/modules/users/entities/user.entity';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Sends requests to the app, signed in as `user` when one is given. */
export function httpClient(app: NestNodeApplication) {
  const send = (method: Method) => (url: string, user?: User | null, body?: object) =>
    app.inject({
      method,
      url,
      payload: body,
      headers: user ? { authorization: `Bearer ${app.get(JwtService).sign({ sub: user.id })}` } : {},
    });
  const withBody = (method: Method) => (url: string, body: object, user?: User | null) =>
    send(method)(url, user, body);

  return {
    get: send('GET'),
    del: send('DELETE'),
    post: withBody('POST'),
    put: withBody('PUT'),
    patch: withBody('PATCH'),
  };
}
