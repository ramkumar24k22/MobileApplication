import express from 'express';
import {
  SUPPORTED_LANGUAGES,
  ALLOWED_LABELS,
  searchIssues,
  getIssueStats,
  getIssueDetails,
  GitHubApiError,
} from '../services/githubService.js';

const router = express.Router();
const SAFE_SEGMENT = /^[A-Za-z0-9_.-]+$/;

function parseListParam(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.flatMap((v) => String(v).split(',')).map((s) => s.trim()).filter(Boolean);
  }
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

router.get('/languages', (_req, res) => {
  res.json({
    languages: SUPPORTED_LANGUAGES,
    labels: ALLOWED_LABELS,
  });
});

router.get('/stats', async (req, res, next) => {
  try {
    const languages = parseListParam(req.query.languages || req.query.language);
    const stats = await getIssueStats(languages);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const languages = parseListParam(req.query.languages || req.query.language);
    const labels = parseListParam(req.query.labels || req.query.label);
    const state = req.query.state === 'closed' ? 'closed' : 'open';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
    const unassignedOnly = req.query.unassigned === 'true';
    const labelMode = req.query.labelMode === 'and' ? 'and' : 'or';
    const page = Number.parseInt(req.query.page, 10) || 1;
    const perPage = Number.parseInt(req.query.perPage || req.query.per_page, 10) || 12;

    const result = await searchIssues({
      query,
      languages,
      labels: labels.length > 0 ? labels : ['good first issue', 'help wanted'],
      state,
      sort,
      unassignedOnly,
      page,
      perPage,
      labelMode,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:owner/:repo/:number', async (req, res, next) => {
  try {
    const { owner, repo, number } = req.params;
    if (!SAFE_SEGMENT.test(owner) || !SAFE_SEGMENT.test(repo)) {
      throw new GitHubApiError('Invalid repository owner or name.', {
        status: 400,
        code: 'INVALID_REPO_SLUG',
      });
    }
    const details = await getIssueDetails(owner, repo, number);
    res.json(details);
  } catch (err) {
    next(err);
  }
});

export default router;
