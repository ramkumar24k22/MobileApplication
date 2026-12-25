import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import issuesRouter from './routes/issues.js';
import reposRouter from './routes/repos.js';
import usersRouter from './routes/users.js';
import { getApiStatus, GitHubApiError } from './services/githubService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (config.corsOrigins.includes(origin) || config.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '64kb' }));

  // Health & API rate-limit status (never exposes GITHUB_TOKEN)
  app.get('/api/health', (_req, res) => {
    res.json(getApiStatus());
  });

  app.use('/api/issues', issuesRouter);
  app.use('/api/repos', reposRouter);
  app.use('/api/users', usersRouter);

  // Unknown API routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint not found.',
      code: 'ENDPOINT_NOT_FOUND',
    });
  });

  // Serve built React SPA when present (production mode)
  const clientDistPath = path.resolve(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    if (err instanceof GitHubApiError) {
      return res.status(err.status).json({
        error: err.message,
        code: err.code,
        rateLimit: err.rateLimit,
      });
    }

    console.error('[FirstPR Server Error]', err?.message || err);
    return res.status(500).json({
      error: 'An unexpected server error occurred.',
      code: 'INTERNAL_SERVER_ERROR',
    });
  });

  return app;
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const app = createApp();
  app.listen(config.port, () => {
    const authLabel = config.githubToken
      ? 'authenticated (GITHUB_TOKEN loaded securely on server)'
      : 'unauthenticated public mode (set GITHUB_TOKEN in server/.env for higher limits)';
    console.log(`FirstPR API running on http://localhost:${config.port}`);
    console.log(`GitHub REST API mode: ${authLabel}`);
  });
}
