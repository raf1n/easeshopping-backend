import type { MailMessage } from '../../src/modules/mail/mail.service';

/** Keeps emails instead of sending them. */
export class FakeMailService {
  readonly outbox: MailMessage[] = [];

  assertConfigured() {}

  send(message: MailMessage): Promise<void> {
    this.outbox.push(message);
    return Promise.resolve();
  }

  sentTo(email: string) {
    return this.outbox.filter((message) => message.to === email);
  }

  /** The token in the newest link to this page. Waits, because some emails are sent after the response. */
  async tokenFor(email: string, page: 'verify-email' | 'reset-password'): Promise<string> {
    const link = new RegExp(`/${page}\\?token=(\\S+)`);
    for (let attempt = 0; attempt < 100; attempt++) {
      const message = this.sentTo(email).findLast(({ text }) => link.test(text));
      if (message) return message.text.match(link)[1];
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error(`No ${page} email was sent to ${email}`);
  }
}

/** Tests decide what the payment gateway answers. */
export class FakeSslCommerzGateway {
  createSession = jest.fn();
  validate = jest.fn();
  findPayment = jest.fn();
}
