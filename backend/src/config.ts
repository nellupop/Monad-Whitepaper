import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.string().default('development'),
  JWT_SECRET: z.string().min(16).default('change-me-change-me'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),

  DATABASE_URL: z.string().min(1).default('postgres://postgres:postgres@localhost:5432/arc_auction'),

  ARC_CHAIN_ID: z.coerce.number().default(5042002),
  ARC_RPC_URL: z.string().default('https://arc-testnet.drpc.org'),
  AUCTION_CONTRACT_ADDRESS: z.string().default('0x89b11EaF4F2F8d4C1252561Fa967BB30EbB2488b'),
  RELAYER_PRIVATE_KEY: z.string().optional().default(''),

  ADMIN_ADDRESSES: z.string().optional().default(''),

  UPLOAD_DIR: z.string().default('uploads'),
  MAX_IMAGE_MB: z.coerce.number().default(10)
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export const adminAddressSet = new Set(
  env.ADMIN_ADDRESSES.split(',')
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean)
);
