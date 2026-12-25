import { PasswordHasher } from '@nestjs/authentication';

/** Real hashes, with a low cost to keep the tests quick. */
export const fastHasher = new PasswordHasher({ logN: 10 });

export const PASSWORD = 'correct horse battery';
export const passwordHash = fastHasher.hash(PASSWORD);
