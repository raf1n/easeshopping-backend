import { PasswordHasher } from '@nestjs/authentication';
import type { DataSource } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { MIN_PASSWORD_LENGTH } from '../../modules/accounts/auth/dto/auth.dto';
import { Password } from '../../modules/accounts/auth/passwords/password.entity';
import { User } from '../../modules/accounts/users/entities/user.entity';
import { runSeed } from './seeding';
import { seedSiteContent } from './site-content';

/** Makes this email address an admin. Without a password, theirs stays as it is. */
export async function seedAdmin(dataSource: DataSource, email: string, password?: string): Promise<void> {
  const hash = password && (await new PasswordHasher().hash(password));
  await dataSource.transaction(async (manager) => {
    const user =
      (await manager.findOneBy(User, { email })) ??
      manager.create(User, { email, fullName: 'Admin', slug: uniqueSlug('admin') });
    const { id: userId } = await manager.save(User, {
      ...user,
      role: 'admin',
      status: 'active',
      emailVerified: true,
    });
    if (hash) await manager.upsert(Password, { userId, hash }, ['userId']);
    await seedSiteContent(manager);
  });
}

if (require.main === module) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  if (!email) throw new Error('Set SEED_ADMIN_EMAIL to the email address of the admin');
  const password = process.env.SEED_ADMIN_PASSWORD || undefined;
  if (password && password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`SEED_ADMIN_PASSWORD needs at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  void runSeed((dataSource) => seedAdmin(dataSource, email, password));
}
