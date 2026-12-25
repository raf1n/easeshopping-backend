import {
  AuthenticationRegistry,
  PasswordResetHandler,
  type PasswordResetAccount,
  type PasswordResetLink,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { composeEmail } from '../../../mail/compose-email';
import { MailService } from '../../../mail/mail.service';
import { User } from '../../users/entities/user.entity';
import { PasswordsService } from '../passwords/passwords.service';

/** Used for forgotten passwords, and for the first password of admins and sellers. */
@Injectable()
export class PasswordEmail extends PasswordResetHandler {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly passwords: PasswordsService,
    private readonly mailService: MailService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    const user = await this.users.findOneBy({ email, status: 'active' });
    return user && { id: user.id, email: user.email, passwordHash: await this.passwords.hashOf(user.id) };
  }

  send({ email, url }: PasswordResetLink): Promise<void> {
    return this.mailService.send({
      to: email,
      subject: 'Choose your EaseShopping password',
      ...composeEmail({
        title: 'Choose your password',
        message: 'You have an EaseShopping account with this address. Choose a new password to get into it.',
        button: { label: 'Choose a password', url },
        note: 'The link works once, within 1 hour. If you did not expect this email, ignore it.',
      }),
    });
  }

  updatePassword(userId: string, hash: string): Promise<void> {
    return this.passwords.save(userId, hash);
  }
}
