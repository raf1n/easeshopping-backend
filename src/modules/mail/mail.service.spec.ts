import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env';
import { MailService } from './mail.service';

describe('MailService', () => {
  const settings = {
    NODE_ENV: 'production',
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: 587,
    SMTP_USER: 'user',
    SMTP_PASSWORD: 'password',
    MAIL_FROM: 'shop@example.com',
  };
  const mailWith = (changes: object = {}) =>
    new MailService(new ConfigService<Env, true>({ ...settings, ...changes }));

  it('is ready when the login and sender are set', () => {
    const mail = mailWith();
    expect(() => mail.assertConfigured()).not.toThrow();
    mail.onModuleDestroy();
  });

  it.each(['SMTP_USER', 'SMTP_PASSWORD', 'MAIL_FROM'])('refuses to send without %s', async (name) => {
    const mail = mailWith({ [name]: undefined });
    await expect(mail.send({ to: 'a@example.com', subject: 'Hi', text: 'Hi', html: 'Hi' })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('prints emails in development when no server is set', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const mail = mailWith({ NODE_ENV: 'development', SMTP_USER: undefined });
    await mail.send({ to: 'a@example.com', subject: 'Hi', text: 'Open this link', html: '' });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('Open this link'));
    log.mockRestore();
  });
});
