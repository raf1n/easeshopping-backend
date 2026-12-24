import type { DataSource } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { User } from '../../modules/users/entities/user.entity';
import { runSeed } from './seeding';
import { seedSiteContent } from './site-content';

/** Makes this email address an admin. They sign in with a Firebase account of the same address. */
export async function seedAdmin(dataSource: DataSource, email: string): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const user =
      (await manager.findOneBy(User, { email })) ??
      manager.create(User, { email, fullName: 'Admin', slug: uniqueSlug('admin') });
    await manager.save(User, { ...user, role: 'admin', status: 'active' });
    await seedSiteContent(manager);
  });
}

if (require.main === module) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  if (!email) throw new Error('Set SEED_ADMIN_EMAIL to the email address of the admin');
  void runSeed((dataSource) => seedAdmin(dataSource, email));
}
