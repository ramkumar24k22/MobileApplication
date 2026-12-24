import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'node:http';
import { createApp } from '../index.js';
import { createGitHubService, GitHubApiError } from '../github.js';

const jsonResponse = (body, options = {}) =>
  new Response(JSON.stringify(body), {
    status: options.status ?? 200,
    headers: options.headers ?? { 'Content-Type': 'application/json' },
  });

test('searches GitHub issues with safe language filters and adds repository language', async () => {
  const requested = [];
  const fetchImpl = async (url, options) => {
    requested.push({ url: new URL(url), options });
    if (new URL(url).pathname === '/search/issues') {
      return jsonResponse({
        total_count: 2,
        incomplete_results: false,
        items: [
          {
            id: 41,
            number: 12,
            title: 'Add a first-run help message',
            body: 'Please explain how to get started with the project so new contributors can follow the setup steps.',
            html_url: 'https://github.com/acme/starter/issues/12',
            repository_url: 'https://api.github.com/repos/acme/starter',
            labels: [{ name: 'good first issue', color: '7057ff' }],
            created_at: '2026-01-02T00:00:00Z',
            comments: 3,
            user: { login: 'contributor' },
          },
          {
            id: 42,
            number: 13,
            title: 'Add a setup example',
            body: 'Please add a setup example that helps new contributors install and run the project locally.',
            html_url: 'https://github.com/acme/starter/issues/13',
            repository_url: 'https://api.github.com/repos/acme/starter',
            labels: [{ name: 'help wanted', color: '008672' }],
            created_at: '2026-01-03T00:00:00Z',
            comments: 1,
            user: { login: 'maintainer' },
          },
        ],
      });
    }
    return jsonResponse({
      language: 'TypeScript',
      stargazers_count: 12,
      forks_count: 3,
      description: 'An open-source starter project.',
      html_url: 'https://github.com/acme/starter',
    });
  };
  const service = createGitHubService({ fetchImpl, token: '' });
  const result = await service.searchIssues({
    query: 'onboarding',
    languages: ['TypeScript', 'not-a-language'],
    label: 'all',
    sort: 'updated',
    order: 'asc',
    page: 1,
    perPage: 7,
  });

  assert.equal(result.totalCount, 2);
  assert.equal(result.items[0].repository, 'acme/starter');
  assert.equal(result.items[0].language, 'TypeScript');
  assert.equal(result.items[0].labels[0].name, 'good first issue');
  assert.equal(result.repositories.length, 1);
  assert.equal(result.repositories[0].matchedIssueCount, 2);
  assert.equal(result.repositories[0].issues.length, 2);
  assert.equal(result.repositories[0].stars, 12);
  assert.equal(result.repositories[0].forks, 3);
  assert.equal(result.repositories[0].description, 'An open-source starter project.');
  assert.match(requested[0].url.searchParams.get('q'), /label:"good first issue","help wanted"/);
  assert.match(requested[0].url.searchParams.get('q'), /language:"TypeScript"/);
  assert.doesNotMatch(requested[0].url.searchParams.get('q'), / OR language:/);
  assert.doesNotMatch(requested[0].url.searchParams.get('q'), /not-a-language/);
  assert.equal(requested[0].url.searchParams.get('sort'), 'updated');
  assert.equal(requested[0].url.searchParams.get('order'), 'asc');
  assert.equal(requested[0].url.searchParams.get('page'), '1');
  assert.equal(requested[0].url.searchParams.get('per_page'), '100');
  assert.equal(requested[0].options.headers.Authorization, undefined);
});

test('merges multi-language issue searches as an OR filter and caches pages', async () => {
  const requested = [];
  const issue = (id, language, createdAt) => ({
    id,
    number: id,
    title: `A ${language} onboarding issue`,
    body: 'Add a setup example.',
    html_url: `https://github.com/acme/${language.toLowerCase()}/issues/${id}`,
    repository_url: `https://api.github.com/repos/acme/${language.toLowerCase()}`,
    labels: [{ name: 'good first issue', color: '7057ff' }],
    created_at: createdAt,
    updated_at: createdAt,
    comments: 1,
    user: { login: 'contributor' },
  });
  const service = createGitHubService({
    token: '',
    fetchImpl: async (url) => {
      const parsed = new URL(url);
      requested.push(parsed);
      if (parsed.pathname === '/search/issues') {
        const searchQuery = parsed.searchParams.get('q');
        const language = searchQuery.includes('language:"Python"') ? 'Python' : 'TypeScript';
        return jsonResponse({
          total_count: language === 'Python' ? 2 : 3,
          incomplete_results: false,
          items: [
            issue(
              language === 'Python' ? 51 : 52,
              language,
              language === 'Python' ? '2026-01-04T00:00:00Z' : '2026-01-03T00:00:00Z',
            ),
          ],
        });
      }
      const language = parsed.pathname.includes('/acme/python') ? 'Python' : 'TypeScript';
      return jsonResponse({
        language,
        stargazers_count: 7,
        forks_count: 2,
        description: `${language} repository`,
        html_url: `https://github.com/acme/${language.toLowerCase()}`,
      });
    },
  });

  const firstPage = await service.searchIssues({
    query: 'onboarding',
    languages: ['Python', 'TypeScript'],
    page: 1,
    perPage: 12,
  });
  const secondPage = await service.searchIssues({
    query: 'onboarding',
    languages: ['Python', 'TypeScript'],
    page: 2,
    perPage: 12,
  });
  const searchRequests = requested.filter((url) => url.pathname === '/search/issues');

  assert.equal(firstPage.totalCount, 2);
  assert.deepEqual(firstPage.items.map((entry) => entry.language), ['Python', 'TypeScript']);
  assert.deepEqual(firstPage.items.map((entry) => entry.id), [51, 52]);
  assert.equal(firstPage.repositories.length, 2);
  assert.equal(secondPage.totalCount, 2);
  assert.deepEqual(secondPage.items, []);
  assert.equal(searchRequests.length, 2);
  assert.deepEqual(
    searchRequests.map((url) => url.searchParams.get('q')).sort(),
    [
      'is:issue is:open label:"good first issue","help wanted" language:"Python" onboarding',
      'is:issue is:open label:"good first issue","help wanted" language:"TypeScript" onboarding',
    ].sort(),
  );
  assert.ok(searchRequests.every((url) =>
    url.searchParams.get('per_page') === '100' && url.searchParams.get('page') === '1'),
  );
});

test('excludes non-English issue titles and descriptions', async () => {
  const service = createGitHubService({
    fetchImpl: async (url) => new URL(url).pathname === '/search/issues'
      ? jsonResponse({
        total_count: 3,
        incomplete_results: false,
        items: [
          {
            id: 61,
            number: 61,
            title: 'Add a setup guide for new contributors',
            body: 'Please explain the installation steps and how to run the project locally.',
            html_url: 'https://github.com/acme/english/issues/61',
            repository_url: 'https://api.github.com/repos/acme/english',
            labels: [],
            created_at: '2026-01-03T00:00:00Z',
            updated_at: '2026-01-03T00:00:00Z',
          },
          {
            id: 62,
            number: 62,
            title: '添加新手安装指南',
            body: '请解释安装步骤以及如何在本地运行项目。',
            html_url: 'https://github.com/acme/chinese/issues/62',
            repository_url: 'https://api.github.com/repos/acme/chinese',
            labels: [],
            created_at: '2026-01-02T00:00:00Z',
            updated_at: '2026-01-02T00:00:00Z',
          },
          {
            id: 63,
            number: 63,
            title: 'Añadir una guía de instalación',
            body: 'Explica los pasos para instalar y ejecutar el proyecto localmente.',
            html_url: 'https://github.com/acme/spanish/issues/63',
            repository_url: 'https://api.github.com/repos/acme/spanish',
            labels: [],
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
          },
        ],
      })
      : jsonResponse({
        language: 'TypeScript',
        stargazers_count: 4,
        forks_count: 1,
        description: '一个帮助贡献者学习的开源项目。',
        html_url: 'https://github.com/acme/english',
      }),
  });

  const result = await service.searchIssues({});

  assert.equal(result.totalCount, 1);
  assert.equal(result.hasMore, false);
  assert.deepEqual(result.items.map((entry) => entry.id), [61]);
  assert.deepEqual(result.repositories.map((repository) => repository.fullName), ['acme/english']);
  assert.equal(result.repositories[0].description, '');
});

test('sends an optional GitHub token only as an authorization header', async () => {
  let observedOptions;
  const service = createGitHubService({
    token: 'server-test-token',
    fetchImpl: async (_url, options) => {
      observedOptions = options;
      return jsonResponse({ total_count: 0, items: [] });
    },
  });

  await service.searchIssues({});

  assert.equal(observedOptions.headers.Authorization, 'Bearer server-test-token');
});

test('reports repository language lookup failures instead of hiding them', async () => {
  const service = createGitHubService({
    fetchImpl: async (url) => new URL(url).pathname === '/search/issues'
      ? jsonResponse({
        total_count: 1,
        items: [{
          id: 8,
          title: 'Document setup for new contributors',
          body: 'Please explain how to install and run the project.',
          html_url: 'https://github.com/acme/docs/issues/8',
          repository_url: 'https://api.github.com/repos/acme/docs',
          labels: [],
        }],
      })
      : jsonResponse(
        { message: 'API rate limit exceeded' },
        { status: 403, headers: { 'x-ratelimit-remaining': '0' } },
      ),
  });

  const result = await service.searchIssues({});

  assert.equal(result.items[0].language, null);
  assert.equal(result.items[0].languageUnavailable, true);
  assert.equal(result.languageWarning.failedRepositories, 1);
  assert.equal(result.repositories[0].stars, null);
});

let server;
let baseUrl;

before(async () => {
  const app = createApp({
    githubService: {
      searchIssues: async (params) => ({
        totalCount: 0,
        items: [],
        params,
      }),
    },
  });
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('validates issue pagination and bounds query input at the Express boundary', async () => {
  const longQuery = 'x'.repeat(150);
  const response = await fetch(
    `${baseUrl}/api/issues?page=-4&per_page=999&q=${longQuery}&languages=Python,TypeScript`,
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.params.page, 1);
  assert.equal(body.params.perPage, 30);
  assert.equal(body.params.query.length, 100);
  assert.deepEqual(body.params.languages, ['Python', 'TypeScript']);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
});

test('returns a clear API error and GitHub reset header for rate limits', async () => {
  const limitedServer = createServer(createApp({
    githubService: {
      searchIssues: async () => {
        throw new GitHubApiError('GitHub API rate limit reached.', 429, '12345');
      },
    },
  }));
  await new Promise((resolve) => limitedServer.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${limitedServer.address().port}/api/issues`);
    const body = await response.json();

    assert.equal(response.status, 429);
    assert.equal(body.error, 'GitHub API rate limit reached.');
    assert.equal(response.headers.get('x-github-ratelimit-reset'), '12345');
  } finally {
    await new Promise((resolve, reject) =>
      limitedServer.close((error) => error ? reject(error) : resolve()),
    );
  }
});
