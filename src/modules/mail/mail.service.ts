import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { Env } from '../../config/env';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

const IMPLICIT_TLS_PORT = 465;

/** Sends email through an SMTP server, which is Brevo unless the settings name another. */
@Injectable()
export class MailService implements OnModuleDestroy {
  private readonly transporter?: Transporter;

  constructor(config: ConfigService<Env, true>) {
    const port = config.get('SMTP_PORT', { infer: true });
    const user = config.get('SMTP_USER', { infer: true });
    const pass = config.get('SMTP_PASSWORD', { infer: true });
    const from = config.get('MAIL_FROM', { infer: true });
    if (!user || !pass || !from) return;

    const secure = port === IMPLICIT_TLS_PORT;
    this.transporter = createTransport(
      {
        host: config.get('SMTP_HOST', { infer: true }),
        port,
        secure,
        requireTLS: !secure,
        auth: { user, pass },
        // Reuses a few connections, so that a newsletter does not open one per recipient.
        pool: true,
      },
      { from },
    );
  }

  /** Fails with 503 when the email settings are missing. */
  assertConfigured(): void {
    if (!this.transporter) throw new ServiceUnavailableException('Email is not configured');
  }

  async send(message: MailMessage): Promise<void> {
    this.assertConfigured();
    await this.transporter.sendMail(message);
  }

  onModuleDestroy() {
    this.transporter?.close();
  }
}
