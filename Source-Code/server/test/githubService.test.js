import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractRepoFullName,
  normalizeIssue,
  SUPPORTED_LANGUAGES,
  ALLOWED_LABELS,
  getApiStatus,
  extractContributionHighlights,
  sanitizeRepoFilePath,
} from '../src/services/githubService.js';

test('extractRepoFullName parses GitHub repository API URLs', () => {
  assert.equal(
    extractRepoFullName('https://api.github.com/repos/facebook/react'),
    'facebook/react'
  );
  assert.equal(extractRepoFullName(''), '');
  assert.equal(extractRepoFullName('https://example.com/other'), '');
});

test('normalizeIssue maps raw GitHub issue payload safely', () => {
  const samplePayload = {
    id: 42,
    number: 108,
    title: 'Fix button alignment on mobile',
    body: 'Steps to reproduce...',
    state: 'open',
    html_url: 'https://github.com/org/repo/issues/108',
    created_at: '2026-01-01T10:00:00Z',
    updated_at: '2026-01-02T10:00:00Z',
    comments: 3,
    reactions: { total_count: 5 },
    repository_url: 'https://api.github.com/repos/org/repo',
    user: {
      login: 'octocat',
      avatar_url: 'https://avatars.githubusercontent.com/u/583231',
      html_url: 'https://github.com/octocat',
    },
    labels: [
      { id: 1, name: 'good first issue', color: '7057ff', description: 'Good for newcomers' },
    ],
    assignees: [],
  };

  const normalized = normalizeIssue(samplePayload, 'JavaScript');
  assert.equal(normalized.id, 42);
  assert.equal(normalized.number, 108);
  assert.equal(normalized.repository.fullName, 'org/repo');
  assert.equal(normalized.repository.owner, 'org');
  assert.equal(normalized.repository.name, 'repo');
  assert.equal(normalized.language, 'JavaScript');
  assert.equal(normalized.reactions, 5);
  assert.equal(normalized.assigneeCount, 0);
  assert.equal(normalized.isPullRequest, false);
  assert.equal(normalized.labels[0].name, 'good first issue');
});

test('supported languages and allowed labels are populated without duplicates', () => {
  assert.ok(SUPPORTED_LANGUAGES.includes('JavaScript'));
  assert.ok(SUPPORTED_LANGUAGES.includes('Python'));
  assert.equal(new Set(SUPPORTED_LANGUAGES).size, SUPPORTED_LANGUAGES.length);
  assert.deepEqual(ALLOWED_LABELS, ['good first issue', 'help wanted']);
});

test('getApiStatus never leaks token secrets', () => {
  const status = getApiStatus();
  assert.equal(status.status, 'ok');
  assert.equal(typeof status.authenticated, 'boolean');
  assert.equal('githubToken' in status, false);
  assert.equal('token' in status, false);
});

test('extractContributionHighlights parses real setup, style, testing, and PR sections', () => {
  const readme = '# Demo\n## Installation\nRun npm install.\n## Running Tests\nRun npm test.';
  const contrib = '## Code Style\nUse ESLint and Prettier.\n## Pull Request Process\nLink your issue.';
  const highlights = extractContributionHighlights(readme, contrib);

  assert.equal(highlights.setup.sections[0].heading, 'Installation');
  assert.equal(highlights.setup.sections[0].source, 'README.md');
  assert.equal(highlights.standards.sections[0].heading, 'Code Style');
  assert.equal(highlights.standards.sections[0].source, 'CONTRIBUTING.md');
  assert.equal(highlights.testing.sections[0].heading, 'Running Tests');
  assert.equal(highlights.pr.sections[0].heading, 'Pull Request Process');
});

test('sanitizeRepoFilePath rejects path traversal and accepts valid repo paths', () => {
  assert.equal(sanitizeRepoFilePath('src/index.js'), 'src/index.js');
  assert.equal(sanitizeRepoFilePath('/README.md'), 'README.md');
  assert.equal(sanitizeRepoFilePath('../secret.env'), '');
  assert.equal(sanitizeRepoFilePath('src/../package.json'), '');
  assert.equal(sanitizeRepoFilePath(''), '');
});
