import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => {
  const isProd = process.env.NODE_ENV === 'production';
  const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    isProd,
    port: Number(process.env.PORT ?? 4000),
    corsOrigins,
    webUrl: process.env.WEB_URL ?? 'http://localhost:3000',
  };
});
