import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env first, falling back to Source-Code/.env
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const parseOrigins = (raw) => {
  if (!raw || !raw.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const config = {
  port: Number.parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  githubToken: (process.env.GITHUB_TOKEN || '').trim(),
  githubApiBase: 'https://api.github.com',
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  cacheTtlMs: Math.max(15, Number.parseInt(process.env.CACHE_TTL_SECONDS || '120', 10)) * 1000,
  userAgent: 'FirstPR-App/1.0',
};
