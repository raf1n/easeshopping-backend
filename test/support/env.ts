import { urlFor, workerDatabase } from './database-url';
import { validEnv } from './valid-env';

// Tests never read the developer's .env file.
Object.assign(process.env, validEnv, {
  NODE_ENV: 'test',
  DATABASE_URL: urlFor(workerDatabase(process.env.JEST_WORKER_ID)),
});
