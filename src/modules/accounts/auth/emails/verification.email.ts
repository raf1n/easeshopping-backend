import {
  AuthenticationRegistry,
  EmailVerificationHandler,
  type EmailVerificationLink,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { composeEmail } from '../../../mail/compose-email';
import { MailService } from '../../../mail/mail.service';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class VerificationEmail extends EmailVerificationHandler {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly mailService: MailService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  send({ email, url }: EmailVerificationLink): Promise<void> {
    return this.mailService.send({
      to: email,
      subject: 'Confirm your email address',
      ...composeEmail({
        title: 'Confirm your email address',
        message: 'Welcome to EaseShopping. Confirm that this address is yours, and you can start shopping.',
        button: { label: 'Confirm my email', url },
        note: 'The link works once, within 24 hours. If you did not sign up, ignore this email.',
      }),
    });
  }

  async markVerified(id: string, email: string): Promise<boolean> {
    const { affected } = await this.users.update({ id, email }, { emailVerified: true });
    return affected === 1;
  }
}
