import { PasswordHasher } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Password } from './password.entity';

@Injectable()
export class PasswordsService {
  constructor(
    @InjectRepository(Password) private readonly passwords: Repository<Password>,
    private readonly hasher: PasswordHasher,
  ) {}

  async hashOf(userId: string): Promise<string | null> {
    const password = await this.passwords.findOneBy({ userId });
    return password?.hash ?? null;
  }

  hash(password: string): Promise<string> {
    return this.hasher.hash(password);
  }

  async save(userId: string, hash: string): Promise<void> {
    await this.passwords.upsert({ userId, hash }, ['userId']);
  }

  /** Takes as long for an unknown user, so that the time does not reveal who has an account. */
  async isCorrect(userId: string | undefined, password: string): Promise<boolean> {
    return this.hasher.verify(password, userId && (await this.hashOf(userId)));
  }
}
