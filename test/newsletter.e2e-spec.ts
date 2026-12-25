import { ServiceUnavailableException } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { MailService } from '../src/modules/mail/mail.service';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('newsletter', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, alice: User;

  const subscribe = (email: string, user?: User) => http.post('/subscriber', { email }, user);
  const sendEmail = (user?: User) =>
    http.post('/subscriber/send-email', { subject: 'Hi', message: 'Sale' }, user);

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    alice = await makeUser(ds);
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => app?.close());

  const spyOnSend = () => jest.spyOn(app.get(MailService), 'send');

  it('accepts anyone, and accepts the same address again', async () => {
    expect((await subscribe('a@example.com')).statusCode).toBe(201);
    const again = await subscribe('A@Example.com');
    expect(again.statusCode).toBe(201);
    expect(again.json()).toEqual({ email: 'a@example.com' });
    expect((await http.get('/subscriber', admin)).json().total).toBe(1);
  });

  it('links the signed-in user and ignores the rest of the body', async () => {
    await http.post('/subscriber', { email: 'a@example.com', userSlug: admin.slug, verified: true }, alice);
    const [saved] = (await http.get('/subscriber?search=a@ex', admin)).json().items;
    expect(saved).toMatchObject({ userSlug: alice.slug, verified: false });
  });

  it('refuses an invalid address', async () => {
    expect((await subscribe('not-an-email')).statusCode).toBe(400);
  });

  it('keeps the list, deletion and sending for admins only', async () => {
    expect((await http.get('/subscriber', alice)).statusCode).toBe(403);
    expect((await http.del('/subscriber/x', alice)).statusCode).toBe(403);
    expect((await sendEmail(alice)).statusCode).toBe(403);
  });

  it('emails subscribers separately', async () => {
    const send = spyOnSend();
    await subscribe('a@example.com');
    await subscribe('b@example.com');
    expect((await sendEmail(admin)).json()).toEqual({ sent: 2, failed: 0 });
    expect(send.mock.calls.map(([message]) => message.to).sort()).toEqual(['a@example.com', 'b@example.com']);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Hi',
        text: expect.stringMatching(/^Sale/),
        html: expect.stringContaining('Sale'),
      }),
    );
  });

  it('lets each subscriber leave through the link in the email', async () => {
    const send = spyOnSend();
    await subscribe('a@example.com');
    await subscribe('b@example.com');
    await sendEmail(admin);
    const [{ text, headers }] = send.mock.calls.map(([message]) => message).filter(({ to }) => to[0] === 'a');
    const [link, token] = text.match(/http:\/\/localhost:3000\/unsubscribe\?token=(\S+)/);
    expect(headers).toEqual({ 'List-Unsubscribe': `<${link}>` });

    expect((await http.post('/subscriber/unsubscribe', { token })).statusCode).toBe(201);
    expect((await http.post('/subscriber/unsubscribe', { token })).statusCode).toBe(201);
    expect((await http.post('/subscriber/unsubscribe', { token: 'x' })).statusCode).toBe(400);
    expect((await http.get('/subscriber', admin)).json().items).toMatchObject([{ email: 'b@example.com' }]);
  });

  it('limits how many addresses one visitor can add', async () => {
    const answers: number[] = [];
    for (let i = 0; i < 21; i++) answers.push((await subscribe(`user${i}@example.com`)).statusCode);
    expect(answers.slice(-2)).toEqual([201, 429]);
  });

  it('continues after a recipient fails', async () => {
    const send = spyOnSend();
    send.mockRejectedValueOnce(new Error('mailbox is full'));
    await subscribe('a@example.com');
    await subscribe('b@example.com');
    expect((await sendEmail(admin)).json()).toEqual({ sent: 1, failed: 1 });
  });

  it('says so when email is not configured', async () => {
    jest.spyOn(app.get(MailService), 'assertConfigured').mockImplementation(() => {
      throw new ServiceUnavailableException('Email is not configured');
    });
    expect((await sendEmail(admin)).statusCode).toBe(503);
  });
});
