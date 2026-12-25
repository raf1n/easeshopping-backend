import { z } from 'zod';

const required = z.string().trim().min(1);
const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

/** A web address without a slash at the end, so that paths can be added to it. */
const withoutSlash = (url: string) => url.trim().replace(/\/+$/, '');
const address = z.url().transform(withoutSlash);

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  DATABASE_URL: required,
  DATABASE_POOL_SIZE: z.coerce.number().int().positive().default(10),
  JWT_SECRET_KEY: z.string().min(32),
  CORS_ORIGINS: required.transform((value) => value.split(',').map(withoutSlash).filter(Boolean)),
  API_URL: address,
  FRONTEND_URL: address,
  /** How many proxies stand in front of the app. Their X-Forwarded-For header gives the visitor's address. */
  TRUSTED_PROXIES: z.coerce.number().int().nonnegative().default(0),
  SHIPPING_FLAT_RATE: z.coerce.number().nonnegative().default(50),

  STORE_ID: required,
  STORE_PASSWORD: required,
  SSLCOMMERZ_LIVE: z.stringbool().default(false),

  /** Lets the hosting's scheduler start jobs. Without it, only the app's own timer does. */
  CRON_SECRET: optional.pipe(z.string().min(16).optional()),

  /** Where pictures are kept. Without these, uploads are off. */
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,

  SMTP_HOST: z.string().trim().default('smtp-relay.brevo.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  MAIL_FROM: optional,
  SEED_ADMIN_EMAIL: optional,
  SEED_ADMIN_PASSWORD: optional,
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (result.success) return result.data;

  // Names and reasons only: values may be secrets.
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment settings:\n${problems.join('\n')}`);
}
