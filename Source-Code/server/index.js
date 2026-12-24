import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createGitHubService, GitHubApiError } from './github.js';

export function createApp({ githubService = createGitHubService() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.get('/api/issues', async (req, res) => {
    const page = Number.parseInt(req.query.page, 10);
    const perPage = Number.parseInt(req.query.per_page, 10);
    const languages = String(req.query.languages ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .slice(0, 15);

    try {
      const results = await githubService.searchIssues({
        query: String(req.query.q ?? '').slice(0, 100),
        language: String(req.query.language ?? ''),
        languages,
        label: String(req.query.label ?? 'all'),
        sort: String(req.query.sort ?? 'created'),
        order: String(req.query.order ?? 'desc'),
        page: Number.isInteger(page) ? Math.min(Math.max(page, 1), 1000) : 1,
        perPage: Number.isInteger(perPage)
          ? Math.min(Math.max(perPage, 1), 30)
          : 12,
      });
      res.json(results);
    } catch (error) {
      const status = error instanceof GitHubApiError ? error.status : 502;
      if (error.retryAfter) res.setHeader('X-GitHub-RateLimit-Reset', error.retryAfter);
      res.status(status).json({
        error:
          error instanceof GitHubApiError
            ? error.message
            : 'Could not load issues from GitHub.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const clientDist = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../client/dist',
  );
  app.use(express.static(clientDist));
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'), (error) => {
      if (error && !res.headersSent) {
        res.status(404).send('Build the client first with npm run build.');
      }
    });
  });
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number.parseInt(process.env.PORT, 10) || 4000;
  createApp().listen(port, () => {
    console.log(`OpenSource Starter API listening on http://localhost:${port}`);
  });
}
