import { validEnv } from './valid-env';

export const MAX_WORKERS = 4;
export const baseUrl = process.env.TEST_DATABASE_URL ?? validEnv.DATABASE_URL;

/** The test database URL with another database name. */
export function urlFor(database: string): string {
  const url = new URL(baseUrl);
  url.pathname = `/${database}`;
  return url.toString();
}

export const templateName = new URL(baseUrl).pathname.slice(1);
export const workerDatabase = (id: string | number) => `${templateName}_${id}`;
