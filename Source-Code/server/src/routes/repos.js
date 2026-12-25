import express from 'express';
import {
  getRepositoryGuide,
  getRepositoryTree,
  getRepositoryFile,
  GitHubApiError,
} from '../services/githubService.js';

const router = express.Router();
const SAFE_SEGMENT = /^[A-Za-z0-9_.-]+$/;

function validateSlug(owner, repo) {
  if (!SAFE_SEGMENT.test(owner) || !SAFE_SEGMENT.test(repo)) {
    throw new GitHubApiError('Invalid repository owner or name.', {
      status: 400,
      code: 'INVALID_REPO_SLUG',
    });
  }
}

router.get('/:owner/:repo/tree', async (req, res, next) => {
  try {
    const { owner, repo } = req.params;
    validateSlug(owner, repo);
    const ref = typeof req.query.ref === 'string' ? req.query.ref : '';
    const tree = await getRepositoryTree(owner, repo, ref);
    res.json(tree);
  } catch (err) {
    next(err);
  }
});

router.get('/:owner/:repo/file', async (req, res, next) => {
  try {
    const { owner, repo } = req.params;
    validateSlug(owner, repo);
    const filePath = typeof req.query.path === 'string' ? req.query.path : '';
    const ref = typeof req.query.ref === 'string' ? req.query.ref : '';
    const file = await getRepositoryFile(owner, repo, filePath, ref);
    res.json(file);
  } catch (err) {
    next(err);
  }
});

router.get('/:owner/:repo', async (req, res, next) => {
  try {
    const { owner, repo } = req.params;
    validateSlug(owner, repo);
    const guide = await getRepositoryGuide(owner, repo);
    res.json(guide);
  } catch (err) {
    next(err);
  }
});

export default router;
