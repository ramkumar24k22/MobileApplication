import express from 'express';
import {
  getUserProfile,
  getUserContributions,
  GitHubApiError,
} from '../services/githubService.js';

const router = express.Router();
const SAFE_USERNAME = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

router.get('/:username', async (req, res, next) => {
  try {
    const { username } = req.params;
    if (!SAFE_USERNAME.test(username)) {
      throw new GitHubApiError('Invalid GitHub username format.', {
        status: 400,
        code: 'INVALID_USERNAME',
      });
    }
    const profile = await getUserProfile(username);
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

router.get('/:username/contributions', async (req, res, next) => {
  try {
    const { username } = req.params;
    if (!SAFE_USERNAME.test(username)) {
      throw new GitHubApiError('Invalid GitHub username format.', {
        status: 400,
        code: 'INVALID_USERNAME',
      });
    }
    const contributions = await getUserContributions(username);
    res.json(contributions);
  } catch (err) {
    next(err);
  }
});

export default router;
