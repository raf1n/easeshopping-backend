import { z } from 'zod';

const required = z.string().trim().min(1);
const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().int().positive().default(8000),
  DATABASE_URL: required,
  JWT_SECRET_KEY: z.string().min(32),
  CORS_ORIGINS: required.transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ),
  API_URL: z.url(),
  FRONTEND_URL: z.url(),
  SHIPPING_FLAT_RATE: z.coerce.number().nonnegative().default(50),

  STORE_ID: required,
  STORE_PASSWORD: required,
  SSLCOMMERZ_LIVE: z.stringbool().default(false),

  FIREBASE_PROJECT_ID: required,
  FIREBASE_CLIENT_EMAIL: required,
  // Hosts usually store the key on one line with escaped line breaks.
  FIREBASE_PRIVATE_KEY: required.transform((value) => value.replace(/\\n/g, '\n')),

  SMTP_HOST: z.string().trim().default('smtp-relay.brevo.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  MAIL_FROM: optional,
  SEED_ADMIN_EMAIL: optional,
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (result.success) return result.data;

  // Names and reasons only: values may be secrets.
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment settings:\n${problems.join('\n')}`);
}
