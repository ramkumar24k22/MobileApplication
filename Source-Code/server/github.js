import { franc } from 'franc-min';

const API_ROOT = 'https://api.github.com';
const LANGUAGE_ALLOWLIST = new Set([
  'C',
  'C++',
  'C#',
  'CSS',
  'Go',
  'HTML',
  'Java',
  'JavaScript',
  'Kotlin',
  'PHP',
  'Python',
  'Ruby',
  'Rust',
  'Swift',
  'TypeScript',
]);
const ENGLISH_FUNCTION_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'before', 'by', 'for', 'from', 'in',
  'is', 'it', 'of', 'on', 'or', 'the', 'to', 'with', 'you',
]);

export class GitHubApiError extends Error {
  constructor(message, status = 502, retryAfter = null) {
    super(message);
    this.name = 'GitHubApiError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function getHeaders(token) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function getJson(url, { fetchImpl, token }) {
  let response;
  try {
    response = await fetchImpl(url, {
      headers: getHeaders(token),
      signal: AbortSignal.timeout(12_000),
    });
  } catch (error) {
    throw new GitHubApiError(
      error.name === 'TimeoutError'
        ? 'GitHub took too long to respond. Please try again.'
        : 'Could not reach GitHub. Check your connection and try again.',
      502,
    );
  }

  if (!response.ok) {
    const retryAfter = response.headers.get('x-ratelimit-reset');
    if (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0') {
      throw new GitHubApiError(
        'GitHub API rate limit reached. Add a server-side GITHUB_TOKEN or try again later.',
        429,
        retryAfter,
      );
    }
    if (response.status === 422) {
      throw new GitHubApiError('GitHub could not process this search. Try a shorter query.', 400);
    }
    if (response.status === 401) {
      throw new GitHubApiError('GitHub rejected the server token. Check GITHUB_TOKEN.', 502);
    }
    throw new GitHubApiError(
      `GitHub returned an error (${response.status}). Please try again.`,
      502,
      retryAfter,
    );
  }

  return response.json();
}

function makeSearchQuery({ query, label, languages }) {
  const clauses = ['is:issue', 'is:open'];
  if (label === 'good first issue' || label === 'help wanted') {
    clauses.push(`label:"${label}"`);
  } else {
    clauses.push('label:"good first issue","help wanted"');
  }
  const safeLanguages = languages.filter((language) => LANGUAGE_ALLOWLIST.has(language));
  if (safeLanguages.length === 1) {
    clauses.push(`language:"${safeLanguages[0]}"`);
  }
  const trimmedQuery = query.trim().slice(0, 100);
  if (trimmedQuery) clauses.push(trimmedQuery);
  return clauses.join(' ');
}

async function withConcurrency(items, limit, callback) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      results[index] = await callback(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

function isEnglishText(text) {
  const sample = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\[[^\]]+\]\([^)]+\)/g, ' ')
    .slice(0, 2000)
    .trim();
  if (!sample || /[^\p{Script=Latin}\p{M}\p{N}\p{P}\p{Z}\p{S}]/u.test(sample)) {
    return false;
  }

  const detectedLanguage = franc(sample, { minLength: 30 });
  if (detectedLanguage === 'eng') return true;
  if (detectedLanguage !== 'und') return false;

  const words = sample.toLowerCase().match(/[a-z]+/g) ?? [];
  return words.length >= 3 && words.some((word) => ENGLISH_FUNCTION_WORDS.has(word));
}

function isEnglishIssue(item) {
  return isEnglishText(`${item.title ?? ''} ${item.body ?? ''}`);
}

export function createGitHubService({
  fetchImpl = globalThis.fetch,
  token = process.env.GITHUB_TOKEN,
  now = () => Date.now(),
} = {}) {
  const repositoryCache = new Map();
  const languageSearchCache = new Map();

  async function searchIssuePage({ query, label, sort, order, language, page }) {
    const searchParams = new URLSearchParams({
      q: makeSearchQuery({ query, label, languages: language ? [language] : [] }),
      sort: ['created', 'updated', 'comments'].includes(sort) ? sort : 'created',
      order: order === 'asc' ? 'asc' : 'desc',
      page: String(page),
      per_page: '100',
    });
    const cacheKey = searchParams.toString();
    const cached = languageSearchCache.get(cacheKey);
    if (cached && cached.expiresAt > now()) return cached.promise;

    const entry = {
      expiresAt: now() + 60 * 1000,
      promise: getJson(`${API_ROOT}/search/issues?${searchParams}`, {
        fetchImpl,
        token,
      }),
    };
    languageSearchCache.set(cacheKey, entry);
    try {
      return await entry.promise;
    } catch (error) {
      if (languageSearchCache.get(cacheKey) === entry) {
        languageSearchCache.delete(cacheKey);
      }
      throw error;
    }
  }

  async function getRepositoryDetails(fullName) {
    const cached = repositoryCache.get(fullName);
    if (cached && cached.expiresAt > now()) return { details: cached.details };

    try {
      const repository = await getJson(
        `${API_ROOT}/repos/${fullName.split('/').map(encodeURIComponent).join('/')}`,
        { fetchImpl, token },
      );
      const details = {
        language: typeof repository.language === 'string' ? repository.language : null,
        stars: Number.isFinite(repository.stargazers_count)
          ? repository.stargazers_count
          : null,
        forks: Number.isFinite(repository.forks_count)
          ? repository.forks_count
          : null,
        description:
          typeof repository.description === 'string' ? repository.description : '',
        htmlUrl:
          typeof repository.html_url === 'string'
            ? repository.html_url
            : `https://github.com/${fullName}`,
      };
      repositoryCache.set(fullName, {
        details,
        expiresAt: now() + 60 * 60 * 1000,
      });
      return { details };
    } catch (error) {
      if (!(error instanceof GitHubApiError)) throw error;
      return { details: null, error: error.message };
    }
  }

  return {
    async searchIssues({
      query = '',
      language = '',
      languages = [],
      label = 'all',
      sort = 'created',
      order = 'desc',
      page = 1,
      perPage = 12,
    }) {
      const selectedLanguages = [
        ...new Set([
          ...languages,
          ...(LANGUAGE_ALLOWLIST.has(language) ? [language] : []),
        ]),
      ].filter((value) => LANGUAGE_ALLOWLIST.has(value));
      let incompleteResults;
      const start = (page - 1) * perPage;
      const end = Math.min(page * perPage, 1000);
      const requiredMatches = Math.min(end + 1, 1000);
      const searchLanguages = selectedLanguages.length ? selectedLanguages : [null];
      const rawTotals = new Map(searchLanguages.map((value) => [value, 0]));
      const candidates = new Map();
      const sortField = sort === 'comments' ? 'comments' : sort === 'updated' ? 'updated_at' : 'created_at';
      const direction = order === 'asc' ? 1 : -1;
      const sortCandidates = () => [...candidates.values()].sort((first, second) => {
        const firstValue = sortField === 'comments'
          ? Number(first.comments ?? 0)
          : Date.parse(first[sortField] ?? '') || 0;
        const secondValue = sortField === 'comments'
          ? Number(second.comments ?? 0)
          : Date.parse(second[sortField] ?? '') || 0;
        return (firstValue - secondValue) * direction;
      });
      let rawHasMore = false;
      incompleteResults = false;
      for (let sourcePage = 1; sourcePage <= 10; sourcePage += 1) {
        const searchResults = await withConcurrency(searchLanguages, 5, async (selectedLanguage) => ({
          language: selectedLanguage,
          data: await searchIssuePage({
            query,
            label,
            sort,
            order,
            language: selectedLanguage,
            page: sourcePage,
          }),
        }));
        for (const { language: matchedLanguage, data } of searchResults) {
          if (sourcePage === 1) {
            rawTotals.set(matchedLanguage, data.total_count ?? 0);
          }
          incompleteResults ||= data.incomplete_results === true;
          for (const item of Array.isArray(data.items) ? data.items : []) {
            if (!candidates.has(item.id)) {
              candidates.set(item.id, matchedLanguage
                ? { ...item, matchedLanguage }
                : item);
            }
          }
        }
        const englishCount = sortCandidates().filter(isEnglishIssue).length;
        rawHasMore = sourcePage < 10
          && [...rawTotals.values()].some((count) => count > sourcePage * 100);
        if (englishCount >= requiredMatches || !rawHasMore) break;
      }
      const englishItems = sortCandidates().filter(isEnglishIssue);
      const totalCount = Math.min(englishItems.length, 1000);
      const hasMore = end < 1000
        && (englishItems.length > end || rawHasMore);
      const items = englishItems.slice(start, end);
      const repositoryNames = [
        ...new Set(
          items
            .map((item) => item.repository_url?.replace(`${API_ROOT}/repos/`, ''))
            .filter((name) => name && /^[\w.-]+\/[\w.-]+$/.test(name)),
        ),
      ];
      const repositoriesByName = new Map(
        await withConcurrency(repositoryNames, 5, async (name) => [
          name,
          await getRepositoryDetails(name),
        ]),
      );
      const failedRepositoryCount = [...repositoriesByName.values()]
        .filter((details) => details.error).length;
      const mappedItems = items.map((item) => {
        const fullName = item.repository_url
          ?.replace(`${API_ROOT}/repos/`, '')
          .split('/')
          .map(decodeURIComponent)
          .join('/');
        const repositoryInfo = fullName
          ? repositoriesByName.get(fullName)
          : null;
        const details = repositoryInfo?.details;
        return {
          id: item.id,
          number: item.number,
          title: item.title,
          body: item.body ?? '',
          htmlUrl: item.html_url,
          repository: fullName ?? 'Unknown repository',
          language: details?.language ?? item.matchedLanguage ?? null,
          languageUnavailable: Boolean(repositoryInfo?.error && !item.matchedLanguage),
          labels: (item.labels ?? []).map((entry) => ({
            name: entry.name,
            color: entry.color,
          })),
          createdAt: item.created_at,
          comments: item.comments ?? 0,
          author: item.user?.login ?? 'Unknown',
        };
      });
      const repositoryGroups = new Map();
      for (const issue of mappedItems) {
        if (issue.repository === 'Unknown repository') continue;
        const group = repositoryGroups.get(issue.repository) ?? {
          fullName: issue.repository,
          language: issue.language,
          issues: [],
        };
        group.issues.push({
          id: issue.id,
          title: issue.title,
          htmlUrl: issue.htmlUrl,
          createdAt: issue.createdAt,
        });
        repositoryGroups.set(issue.repository, group);
      }
      const repositories = [...repositoryGroups.values()].map((group) => {
        const repositoryInfo = repositoriesByName.get(group.fullName);
        const details = repositoryInfo?.details;
        return {
          fullName: group.fullName,
          detailsUnavailable: Boolean(repositoryInfo?.error),
          htmlUrl: details?.htmlUrl ?? `https://github.com/${group.fullName}`,
          description: isEnglishText(details?.description ?? '') ? details.description : '',
          language: details?.language ?? group.language ?? null,
          languageUnavailable: Boolean(repositoryInfo?.error && !group.language),
          stars: details?.stars ?? null,
          forks: details?.forks ?? null,
          matchedIssueCount: group.issues.length,
          issues: group.issues,
        };
      });

      return {
        totalCount,
        hasMore,
        incompleteResults,
        languageWarning: failedRepositoryCount
          ? {
              failedRepositories: failedRepositoryCount,
              message:
                'Some repository details could not be loaded from GitHub.',
            }
          : null,
        items: mappedItems,
        repositories,
      };
    },
  };
}
