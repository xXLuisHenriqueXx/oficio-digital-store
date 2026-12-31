import 'dotenv/config';
import { z } from 'zod';

const urlSchema = z.string().url();

const frontendOriginsSchema = z
  .string()
  .min(1, 'FRONTEND_URL é obrigatória')
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
  .refine(
    (origins) => origins.length > 0 && origins.every((origin) => urlSchema.safeParse(origin).success),
    'FRONTEND_URL deve conter uma ou mais URLs válidas separadas por vírgula',
  );

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  FRONTEND_URL: frontendOriginsSchema,
  PAYMENT_GATEWAY_MODE: z.string().min(1).default('simulated'),
  WEBHOOK_SECRET: z.string().min(1, 'WEBHOOK_SECRET é obrigatório'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET deve ter ao menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Variáveis de ambiente inválidas:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const frontendOrigins = parsed.data.FRONTEND_URL;

export const env = {
  ...parsed.data,
  FRONTEND_URL: frontendOrigins[0]!,
  FRONTEND_ORIGINS: frontendOrigins,
};
