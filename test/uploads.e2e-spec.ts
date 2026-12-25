import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import { httpClient } from './support/http';
import { validEnv } from './support/valid-env';

describe('uploads', () => {
  let app: NestNodeApplication;
  beforeAll(async () => {
    app = await createTestApp();
    await resetDb(app);
  });
  afterAll(() => app?.close());

  it('lets signed-in people send a picture to Cloudinary', async () => {
    const http = httpClient(app);
    expect((await http.post('/uploads', {})).statusCode).toBe(401);

    const answer = await http.post('/uploads', {}, await makeUser(app.get(DataSource)));
    expect(answer.statusCode).toBe(201);
    expect(answer.json()).toMatchObject({
      url: `https://api.cloudinary.com/v1_1/${validEnv.CLOUDINARY_CLOUD_NAME}/image/upload`,
      fields: { api_key: validEnv.CLOUDINARY_API_KEY, signature: expect.stringMatching(/^[0-9a-f]{40}$/) },
    });
  });
});
