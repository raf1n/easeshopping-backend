export const validEnv: Record<string, string> = {
  PORT: '8000',
  DATABASE_URL: 'postgres://easeshopping:easeshopping@localhost:5433/easeshopping_test',
  JWT_SECRET_KEY: 'test-only-secret-that-is-32-characters-long',
  CORS_ORIGINS: 'http://localhost:3000,http://localhost:3010',
  API_URL: 'http://localhost:8000',
  FRONTEND_URL: 'http://localhost:3000',
  STORE_ID: 'test-store',
  STORE_PASSWORD: 'test-store-password',
  CRON_SECRET: 'test-only-cron-secret',
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: '1234',
  CLOUDINARY_API_SECRET: 'test-only-cloudinary-secret',
};
