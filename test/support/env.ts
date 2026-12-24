import { validEnv } from './valid-env';

// Tests never read the developer's .env file.
Object.assign(process.env, validEnv, { NODE_ENV: 'test' });
