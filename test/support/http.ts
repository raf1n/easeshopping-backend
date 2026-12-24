import { TokenService } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import type { User } from '../../src/modules/accounts/users/entities/user.entity';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Sends requests to the app, signed in as `user` when one is given. */
export function httpClient(app: NestNodeApplication) {
  const tokens = new Map<string, Promise<{ accessToken: string }>>();
  const authHeaders = async (user?: User | null): Promise<Record<string, string>> => {
    if (!user) return {};
    if (!tokens.has(user.id)) tokens.set(user.id, app.get(TokenService).issue(user.id));
    return { authorization: `Bearer ${(await tokens.get(user.id)).accessToken}` };
  };
  const send = (method: Method) => async (url: string, user?: User | null, body?: object) =>
    app.inject({ method, url, payload: body, headers: await authHeaders(user) });
  const withBody = (method: Method) => (url: string, body: object, user?: User | null) =>
    send(method)(url, user, body);
  const upload = async (url: string, file: { name: string; content: string }, user?: User | null) => {
    const boundary = 'test-boundary';
    const payload = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="file"; filename="${file.name}"`,
      'Content-Type: text/csv',
      '',
      file.content,
      `--${boundary}--`,
      '',
    ].join('\r\n');
    const headers = {
      ...(await authHeaders(user)),
      'content-type': `multipart/form-data; boundary=${boundary}`,
    };
    return app.inject({ method: 'POST', url, payload, headers });
  };

  /** Sends a form without signing in, as the payment gateway does. */
  const postForm = (url: string, fields: Record<string, string> = {}) =>
    app.inject({
      method: 'POST',
      url,
      payload: new URLSearchParams(fields).toString(),
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });

  return {
    upload,
    postForm,
    get: send('GET'),
    del: send('DELETE'),
    post: withBody('POST'),
    put: withBody('PUT'),
    patch: withBody('PATCH'),
  };
}
