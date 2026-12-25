import { config } from '../config.js';

const cache = new Map();
const MAX_CACHE_ENTRIES = 250;

const lastRateLimit = {
  core: null,
  search: null,
};

export class GitHubApiError extends Error {
  constructor(message, { status = 500, code = 'GITHUB_API_ERROR', rateLimit = null, details = null } = {}) {
    super(message);
    this.name = 'GitHubApiError';
    this.status = status;
    this.code = code;
    this.rateLimit = rateLimit;
    this.details = details;
  }
}

export const SUPPORTED_LANGUAGES = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'C',
  'C#',
  'Go',
  'Rust',
  'Ruby',
  'PHP',
  'Swift',
  'Kotlin',
  'Dart',
  'HTML',
  'CSS',
  'Shell',
  'Jupyter Notebook',
];

export const ALLOWED_LABELS = ['good first issue', 'help wanted'];

const SORT_MAP = {
  newest: { sort: 'created', order: 'desc' },
  oldest: { sort: 'created', order: 'asc' },
  recently_updated: { sort: 'updated', order: 'desc' },
  most_commented: { sort: 'comments', order: 'desc' },
  least_commented: { sort: 'comments', order: 'asc' },
  most_reactions: { sort: 'reactions', order: 'desc' },
};

function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of cache.entries()) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
}

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data, ttlMs = config.cacheTtlMs) {
  pruneCache();
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function parseRateLimit(headers) {
  const limit = Number.parseInt(headers.get('x-ratelimit-limit') || '', 10);
  const remaining = Number.parseInt(headers.get('x-ratelimit-remaining') || '', 10);
  const reset = Number.parseInt(headers.get('x-ratelimit-reset') || '', 10);
  const used = Number.parseInt(headers.get('x-ratelimit-used') || '', 10);
  if (Number.isNaN(limit) && Number.isNaN(remaining)) return null;
  return {
    limit: Number.isNaN(limit) ? null : limit,
    remaining: Number.isNaN(remaining) ? null : remaining,
    used: Number.isNaN(used) ? null : used,
    resetAt: Number.isNaN(reset) ? null : new Date(reset * 1000).toISOString(),
    authenticated: Boolean(config.githubToken),
  };
}

function buildHeaders(accept = 'application/vnd.github+json') {
  const headers = {
    Accept: accept,
    'User-Agent': config.userAgent,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (config.githubToken) {
    headers.Authorization = `Bearer ${config.githubToken}`;
  }
  return headers;
}

export async function githubFetch(endpointPath, { bucket = 'core', accept, cacheKey, ttlMs } = {}) {
  if (cacheKey) {
    const cached = getCached(cacheKey);
    if (cached !== null) {
      return {
        data: cached,
        rateLimit: lastRateLimit[bucket],
        cached: true,
      };
    }
  }

  const url = `${config.githubApiBase}${endpointPath}`;
  let response;
  try {
    response = await fetch(url, {
      headers: buildHeaders(accept),
      signal: AbortSignal.timeout(15000),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new GitHubApiError('GitHub API request timed out. Please try again.', {
        status: 504,
        code: 'GITHUB_TIMEOUT',
      });
    }
    throw new GitHubApiError('Unable to reach GitHub API. Check your internet connection.', {
      status: 502,
      code: 'GITHUB_NETWORK_ERROR',
    });
  }

  const rateLimit = parseRateLimit(response.headers);
  if (rateLimit) {
    lastRateLimit[bucket] = rateLimit;
  }

  if (!response.ok) {
    let bodyMessage = '';
    try {
      const errorJson = await response.json();
      bodyMessage = errorJson?.message || '';
    } catch {
      bodyMessage = '';
    }

    if (response.status === 403 || response.status === 429) {
      const isRateLimited =
        response.status === 429 ||
        rateLimit?.remaining === 0 ||
        /rate limit/i.test(bodyMessage);

      if (isRateLimited) {
        const resetText = rateLimit?.resetAt
          ? ` Resets at ${new Date(rateLimit.resetAt).toLocaleTimeString()}.`
          : '';
        throw new GitHubApiError(
          `GitHub API rate limit reached.${resetText} Configure GITHUB_TOKEN in server/.env for higher limits.`,
          {
            status: 429,
            code: 'RATE_LIMIT_EXCEEDED',
            rateLimit,
          }
        );
      }
    }

    if (response.status === 401) {
      throw new GitHubApiError(
        'GitHub API authentication failed. Verify GITHUB_TOKEN in server/.env is valid.',
        {
          status: 401,
          code: 'INVALID_TOKEN',
          rateLimit,
        }
      );
    }

    if (response.status === 404) {
      throw new GitHubApiError(bodyMessage || 'Requested GitHub resource was not found.', {
        status: 404,
        code: 'NOT_FOUND',
        rateLimit,
      });
    }

    if (response.status === 422) {
      throw new GitHubApiError(
        bodyMessage || 'Search query was rejected by GitHub. Try simplifying your filters.',
        {
          status: 422,
          code: 'VALIDATION_FAILED',
          rateLimit,
        }
      );
    }

    throw new GitHubApiError(bodyMessage || `GitHub API returned HTTP ${response.status}.`, {
      status: response.status >= 500 ? 502 : response.status,
      code: 'GITHUB_API_ERROR',
      rateLimit,
    });
  }

  const data = await response.json();
  if (cacheKey) {
    setCached(cacheKey, data, ttlMs);
  }
  return { data, rateLimit, cached: false };
}

export function extractRepoFullName(repositoryUrl = '') {
  const match = repositoryUrl.match(/repos\/([^/]+\/[^/]+)$/);
  return match ? match[1] : '';
}

export function normalizeIssue(item, primaryLanguage = null) {
  const repoFullName = extractRepoFullName(item.repository_url);
  const [owner = '', repoName = ''] = repoFullName.split('/');

  return {
    id: item.id,
    number: item.number,
    title: item.title,
    body: item.body || '',
    state: item.state,
    htmlUrl: item.html_url,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    comments: item.comments || 0,
    reactions: item.reactions?.total_count || 0,
    author: item.user
      ? {
          login: item.user.login,
          avatarUrl: item.user.avatar_url,
          htmlUrl: item.user.html_url,
        }
      : null,
    repository: {
      fullName: repoFullName,
      owner,
      name: repoName,
      htmlUrl: repoFullName ? `https://github.com/${repoFullName}` : '',
    },
    language: primaryLanguage || null,
    labels: (item.labels || []).map((label) => ({
      id: label.id,
      name: label.name,
      color: label.color || '30363d',
      description: label.description || '',
    })),
    assigneeCount: Array.isArray(item.assignees) ? item.assignees.length : 0,
    isPullRequest: Boolean(item.pull_request),
  };
}

function sanitizeSearchTerm(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
}

function normalizeLanguage(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const match = SUPPORTED_LANGUAGES.find(
    (lang) => lang.toLowerCase() === trimmed.toLowerCase()
  );
  return match || trimmed.replace(/[^a-zA-Z0-9+#.\- ]/g, '').slice(0, 30);
}

function buildSearchQuery({ query, languages, labels, state, unassignedOnly, minComments }) {
  const parts = ['is:issue'];

  if (state === 'closed') {
    parts.push('is:closed');
  } else {
    parts.push('is:open');
  }

  parts.push('archived:false');

  const safeQuery = sanitizeSearchTerm(query);
  if (safeQuery) {
    parts.push(safeQuery);
  }

  const normalizedLabels = (labels || [])
    .map((l) => l.trim().toLowerCase())
    .filter((l) => ALLOWED_LABELS.includes(l));

  const targetLabels = normalizedLabels.length > 0 ? normalizedLabels : ['good first issue'];
  for (const label of targetLabels) {
    parts.push(`label:"${label}"`);
  }

  // GitHub Search API accepts multiple language: qualifiers with OR semantics only when needed;
  // For single language, use language:"X". For multiple, pass separate queries or pick first for exact qualifier.
  const normalizedLanguages = (languages || []).map(normalizeLanguage).filter(Boolean);
  if (normalizedLanguages.length === 1) {
    parts.push(`language:"${normalizedLanguages[0]}"`);
  }

  if (unassignedOnly) {
    parts.push('no:assignee');
  }

  if (typeof minComments === 'number' && minComments > 0) {
    parts.push(`comments:>=${minComments}`);
  }

  return parts.join(' ');
}

export async function searchIssues({
  query = '',
  languages = [],
  labels = ['good first issue'],
  state = 'open',
  sort = 'newest',
  unassignedOnly = false,
  page = 1,
  perPage = 12,
  labelMode = 'or',
} = {}) {
  const safePage = Math.max(1, Math.min(Number.parseInt(page, 10) || 1, 100));
  const safePerPage = Math.max(1, Math.min(Number.parseInt(perPage, 10) || 12, 50));
  const sortConfig = SORT_MAP[sort] || SORT_MAP.newest;

  const cleanLabels = (Array.isArray(labels) ? labels : [labels])
    .filter(Boolean)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => ALLOWED_LABELS.includes(l));
  const effectiveLabels = cleanLabels.length > 0 ? cleanLabels : ['good first issue'];

  const cleanLanguages = (Array.isArray(languages) ? languages : [languages])
    .map(normalizeLanguage)
    .filter(Boolean);

  // If user selected both labels with OR mode or multiple languages, merge safely without duplicate requests
  // when GitHub Search API lacks boolean OR on label:/language:.
  if (cleanLanguages.length > 1 || (effectiveLabels.length > 1 && labelMode === 'or')) {
    const langList = cleanLanguages.length > 0 ? cleanLanguages.slice(0, 3) : [''];
    const labelList =
      effectiveLabels.length > 1 && labelMode === 'or' ? effectiveLabels : [effectiveLabels];

    const combos = [];
    for (const lang of langList) {
      for (const lbl of labelList) {
        combos.push({
          language: lang,
          labels: Array.isArray(lbl) ? lbl : [lbl],
        });
      }
    }

    // Keep GitHub API calls bounded (max 3 combos per request)
    const activeCombos = combos.slice(0, 3);
    const perComboLimit = Math.max(safePerPage, 15);

    const results = await Promise.all(
      activeCombos.map(async (combo) => {
        const q = buildSearchQuery({
          query,
          languages: combo.language ? [combo.language] : [],
          labels: combo.labels,
          state,
          unassignedOnly,
        });
        const params = new URLSearchParams({
          q,
          sort: sortConfig.sort,
          order: sortConfig.order,
          page: String(safePage),
          per_page: String(Math.min(perComboLimit, 30)),
        });
        const endpoint = `/search/issues?${params.toString()}`;
        const res = await githubFetch(endpoint, {
          bucket: 'search',
          cacheKey: `issues:${endpoint}`,
        });
        return {
          ...res,
          language: combo.language || null,
          query: q,
        };
      })
    );

    const seen = new Set();
    const merged = [];
    let totalCount = 0;
    let latestRateLimit = null;
    let allCached = true;

    for (const r of results) {
      totalCount += r.data.total_count || 0;
      if (r.rateLimit) latestRateLimit = r.rateLimit;
      if (!r.cached) allCached = false;
      for (const item of r.data.items || []) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        merged.push(normalizeIssue(item, r.language));
      }
    }

    merged.sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return new Date(a.createdAt) - new Date(b.createdAt);
        case 'recently_updated':
          return new Date(b.updatedAt) - new Date(a.updatedAt);
        case 'most_commented':
          return b.comments - a.comments;
        case 'least_commented':
          return a.comments - b.comments;
        case 'most_reactions':
          return b.reactions - a.reactions;
        case 'newest':
        default:
          return new Date(b.createdAt) - new Date(a.createdAt);
      }
    });

    const cappedTotal = Math.min(totalCount, 1000);
    return {
      items: merged.slice(0, safePerPage),
      totalCount,
      accessibleTotal: cappedTotal,
      page: safePage,
      perPage: safePerPage,
      totalPages: Math.max(1, Math.ceil(cappedTotal / safePerPage)),
      incompleteResults: results.some((r) => r.data.incomplete_results),
      rateLimit: latestRateLimit,
      cached: allCached,
      queryDescription: results.map((r) => r.query).join(' OR '),
    };
  }

  const singleLang = cleanLanguages[0] || '';
  const q = buildSearchQuery({
    query,
    languages: singleLang ? [singleLang] : [],
    labels: effectiveLabels,
    state,
    unassignedOnly,
  });

  const params = new URLSearchParams({
    q,
    sort: sortConfig.sort,
    order: sortConfig.order,
    page: String(safePage),
    per_page: String(safePerPage),
  });

  const endpoint = `/search/issues?${params.toString()}`;
  const { data, rateLimit, cached } = await githubFetch(endpoint, {
    bucket: 'search',
    cacheKey: `issues:${endpoint}`,
  });

  const items = (data.items || []).map((item) => normalizeIssue(item, singleLang || null));
  const totalCount = data.total_count || 0;
  const accessibleTotal = Math.min(totalCount, 1000);

  return {
    items,
    totalCount,
    accessibleTotal,
    page: safePage,
    perPage: safePerPage,
    totalPages: Math.max(1, Math.ceil(accessibleTotal / safePerPage)),
    incompleteResults: Boolean(data.incomplete_results),
    rateLimit,
    cached,
    queryDescription: q,
  };
}

export async function getIssueStats(languages = []) {
  const cleanLanguages = (Array.isArray(languages) ? languages : [languages])
    .map(normalizeLanguage)
    .filter(Boolean);

  const langQualifier = cleanLanguages.length === 1 ? ` language:"${cleanLanguages[0]}"` : '';

  const [goodFirstRes, helpWantedRes] = await Promise.all([
    githubFetch(
      `/search/issues?q=${encodeURIComponent(`is:issue is:open archived:false label:"good first issue"${langQualifier}`)}&per_page=1`,
      { bucket: 'search', cacheKey: `stats:gfi:${langQualifier}`, ttlMs: 5 * 60 * 1000 }
    ),
    githubFetch(
      `/search/issues?q=${encodeURIComponent(`is:issue is:open archived:false label:"help wanted"${langQualifier}`)}&per_page=1`,
      { bucket: 'search', cacheKey: `stats:hw:${langQualifier}`, ttlMs: 5 * 60 * 1000 }
    ),
  ]);

  return {
    goodFirstIssueCount: goodFirstRes.data.total_count || 0,
    helpWantedCount: helpWantedRes.data.total_count || 0,
    languageFilter: cleanLanguages.length === 1 ? cleanLanguages[0] : null,
    rateLimit: helpWantedRes.rateLimit || goodFirstRes.rateLimit,
    cached: Boolean(goodFirstRes.cached && helpWantedRes.cached),
  };
}

export function extractContributionHighlights(readmeText = '', contributingText = '') {
  const categories = [
    { key: 'setup', label: 'Setup & Installation', pattern: /\b(setup|set up|install|getting started|develop|prerequisite|build|run locally|environment|clone|fork)/i },
    { key: 'standards', label: 'Coding Standards & Style', pattern: /\b(style|lint|format|prettier|eslint|convention|standard|commit|branch|naming|type.?check|code quality)/i },
    { key: 'testing', label: 'Testing Requirements', pattern: /\b(test|pytest|jest|vitest|unit|integration|ci\b|check|coverage|verify)/i },
    { key: 'pr', label: 'Pull Request Workflow', pattern: /\b(pull request|pr\b|submit|review|changelog|issue|contribut)/i },
  ];

  const extractSectionsFromMarkdown = (markdown, sourceName) => {
    if (!markdown || typeof markdown !== 'string') return [];
    const lines = markdown.split(/\r?\n/);
    const sections = [];
    let current = null;

    for (const line of lines) {
      const headingMatch = line.match(/^(#{1,4})\s+(.+?)\s*$/);
      if (headingMatch) {
        if (current && current.bodyLines.length > 0) {
          sections.push(current);
        }
        current = {
          heading: headingMatch[2].replace(/[`*_]/g, '').trim(),
          level: headingMatch[1].length,
          source: sourceName,
          bodyLines: [],
        };
      } else if (current) {
        current.bodyLines.push(line);
      }
    }
    if (current && current.bodyLines.length > 0) {
      sections.push(current);
    }
    return sections;
  };

  // Prioritize CONTRIBUTING.md over README.md when extracting real guidelines
  const allSections = [
    ...extractSectionsFromMarkdown(contributingText, 'CONTRIBUTING.md'),
    ...extractSectionsFromMarkdown(readmeText, 'README.md'),
  ];

  const result = {};
  for (const cat of categories) {
    const matched = allSections.filter((sec) => cat.pattern.test(sec.heading));
    result[cat.key] = {
      label: cat.label,
      sections: matched.slice(0, 3).map((sec) => ({
        heading: sec.heading,
        source: sec.source,
        excerpt: sec.bodyLines.join('\n').trim().slice(0, 750),
      })),
    };
  }

  return result;
}

async function fetchContributingFile(safeOwner, safeRepo, slug) {
  const candidates = [
    'CONTRIBUTING.md',
    '.github/CONTRIBUTING.md',
    'docs/CONTRIBUTING.md',
    'contributing.md',
  ];

  for (const candidatePath of candidates) {
    try {
      const res = await githubFetch(
        `/repos/${safeOwner}/${safeRepo}/contents/${candidatePath}`,
        {
          bucket: 'core',
          cacheKey: `repo-contrib:${slug}:${candidatePath}`,
          ttlMs: 10 * 60 * 1000,
        }
      );
      if (res.data?.html_url && res.data?.content) {
        const decoded = Buffer.from(res.data.content, 'base64').toString('utf8');
        return {
          path: candidatePath,
          url: res.data.html_url,
          content: decoded,
        };
      }
    } catch (err) {
      if (err instanceof GitHubApiError && err.status === 404) {
        continue;
      }
      // For rate limit or network failures, stop probing additional paths
      break;
    }
  }
  return null;
}

export async function getRepositoryGuide(owner, repo) {
  const safeOwner = owner.trim();
  const safeRepo = repo.trim();
  const slug = `${safeOwner}/${safeRepo}`;

  const [repoRes, languagesRes, issuesRes, contributingRes, readmeRes] = await Promise.allSettled([
    githubFetch(`/repos/${safeOwner}/${safeRepo}`, {
      bucket: 'core',
      cacheKey: `repo:${slug}`,
      ttlMs: 5 * 60 * 1000,
    }),
    githubFetch(`/repos/${safeOwner}/${safeRepo}/languages`, {
      bucket: 'core',
      cacheKey: `repo-langs:${slug}`,
      ttlMs: 10 * 60 * 1000,
    }),
    githubFetch(
      `/search/issues?q=${encodeURIComponent(`repo:${slug} is:issue is:open label:"good first issue"`)}&per_page=6&sort=updated&order=desc`,
      { bucket: 'search', cacheKey: `repo-gfi:${slug}`, ttlMs: 3 * 60 * 1000 }
    ),
    fetchContributingFile(safeOwner, safeRepo, slug),
    githubFetch(`/repos/${safeOwner}/${safeRepo}/readme`, {
      bucket: 'core',
      cacheKey: `repo-readme:${slug}`,
      ttlMs: 10 * 60 * 1000,
    }),
  ]);

  if (repoRes.status === 'rejected') {
    throw repoRes.reason;
  }

  const repoData = repoRes.value.data;
  const languages = languagesRes.status === 'fulfilled' ? languagesRes.value.data : {};
  const gfiIssues =
    issuesRes.status === 'fulfilled'
      ? (issuesRes.value.data.items || []).map((item) => normalizeIssue(item, repoData.language))
      : [];

  let readmeSnippet = '';
  let readmeUrl = '';
  let readmeTruncated = false;
  if (readmeRes.status === 'fulfilled' && readmeRes.value.data?.content) {
    readmeUrl = readmeRes.value.data.html_url || '';
    const decoded = Buffer.from(readmeRes.value.data.content, 'base64').toString('utf8');
    readmeTruncated = decoded.length > 12000;
    readmeSnippet = decoded.slice(0, 12000);
  }

  let contributingUrl = null;
  let contributingPath = null;
  let contributingSnippet = '';
  let contributingTruncated = false;
  if (contributingRes.status === 'fulfilled' && contributingRes.value) {
    contributingUrl = contributingRes.value.url;
    contributingPath = contributingRes.value.path;
    const raw = contributingRes.value.content || '';
    contributingTruncated = raw.length > 12000;
    contributingSnippet = raw.slice(0, 12000);
  }

  const contributionHighlights = extractContributionHighlights(
    readmeSnippet,
    contributingSnippet
  );

  return {
    fullName: repoData.full_name,
    owner: repoData.owner?.login || safeOwner,
    name: repoData.name,
    avatarUrl: repoData.owner?.avatar_url || '',
    description: repoData.description || '',
    htmlUrl: repoData.html_url,
    homepage: repoData.homepage || '',
    stars: repoData.stargazers_count || 0,
    forks: repoData.forks_count || 0,
    openIssues: repoData.open_issues_count || 0,
    watchers: repoData.subscribers_count || 0,
    defaultBranch: repoData.default_branch || 'main',
    license: repoData.license?.spdx_id || repoData.license?.name || null,
    primaryLanguage: repoData.language || null,
    topics: Array.isArray(repoData.topics) ? repoData.topics : [],
    updatedAt: repoData.updated_at,
    languages,
    hasContributingGuide: Boolean(contributingUrl),
    contributingPath,
    contributingUrl,
    contributingSnippet,
    contributingTruncated,
    readmeUrl,
    readmeSnippet,
    readmeTruncated,
    contributionHighlights,
    goodFirstIssues: gfiIssues,
    rateLimit: repoRes.value.rateLimit,
  };
}

export function sanitizeRepoFilePath(rawPath = '') {
  if (typeof rawPath !== 'string') return '';
  const cleaned = rawPath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.length > 400) return '';
  if (cleaned.includes('\0')) return '';
  const segments = cleaned.split('/');
  if (segments.some((seg) => !seg || seg === '..' || seg === '.')) return '';
  return cleaned;
}

export async function getRepositoryTree(owner, repo, ref = '') {
  const safeOwner = owner.trim();
  const safeRepo = repo.trim();
  const slug = `${safeOwner}/${safeRepo}`;

  let targetBranch = (ref || '').trim();
  let latestRateLimit = null;

  if (!targetBranch) {
    const repoMeta = await githubFetch(`/repos/${safeOwner}/${safeRepo}`, {
      bucket: 'core',
      cacheKey: `repo:${slug}`,
      ttlMs: 5 * 60 * 1000,
    });
    targetBranch = repoMeta.data?.default_branch || 'main';
    latestRateLimit = repoMeta.rateLimit;
  }

  const encodedBranch = encodeURIComponent(targetBranch);
  const treeRes = await githubFetch(
    `/repos/${safeOwner}/${safeRepo}/git/trees/${encodedBranch}?recursive=1`,
    {
      bucket: 'core',
      cacheKey: `repo-tree:${slug}:${targetBranch}`,
      ttlMs: 5 * 60 * 1000,
    }
  );

  const rawTree = Array.isArray(treeRes.data?.tree) ? treeRes.data.tree : [];
  const MAX_TREE_ENTRIES = 500;

  // Sort shallowest entries first so root files and top-level folders are never dropped by capping
  const sorted = [...rawTree]
    .filter((entry) => entry && entry.path && (entry.type === 'tree' || entry.type === 'blob'))
    .sort((a, b) => {
      const depthA = a.path.split('/').length;
      const depthB = b.path.split('/').length;
      if (depthA !== depthB) return depthA - depthB;
      if (a.type !== b.type) return a.type === 'tree' ? -1 : 1;
      return a.path.localeCompare(b.path);
    });

  const limited = sorted.slice(0, MAX_TREE_ENTRIES).map((entry) => ({
    path: entry.path,
    type: entry.type === 'tree' ? 'dir' : 'file',
    size: typeof entry.size === 'number' ? entry.size : null,
  }));

  return {
    fullName: slug,
    owner: safeOwner,
    repo: safeRepo,
    branch: targetBranch,
    truncated: Boolean(treeRes.data?.truncated) || sorted.length > MAX_TREE_ENTRIES,
    totalEntries: rawTree.length,
    shownEntries: limited.length,
    tree: limited,
    rateLimit: treeRes.rateLimit || latestRateLimit,
    cached: Boolean(treeRes.cached),
  };
}

export async function getRepositoryFile(owner, repo, filePath, ref = '') {
  const safePath = sanitizeRepoFilePath(filePath);
  if (!safePath) {
    throw new GitHubApiError('Invalid repository file path.', {
      status: 400,
      code: 'INVALID_FILE_PATH',
    });
  }

  const safeOwner = owner.trim();
  const safeRepo = repo.trim();
  const encodedPath = safePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const querySuffix = ref && ref.trim() ? `?ref=${encodeURIComponent(ref.trim())}` : '';
  const endpoint = `/repos/${safeOwner}/${safeRepo}/contents/${encodedPath}${querySuffix}`;

  const { data, rateLimit, cached } = await githubFetch(endpoint, {
    bucket: 'core',
    cacheKey: `repo-file:${safeOwner}/${safeRepo}:${safePath}:${ref || 'default'}`,
    ttlMs: 10 * 60 * 1000,
  });

  if (Array.isArray(data) || data.type !== 'file') {
    throw new GitHubApiError('Selected path is not a readable file.', {
      status: 400,
      code: 'NOT_A_FILE',
      rateLimit,
    });
  }

  const MAX_PREVIEW_BYTES = 64 * 1024;
  if (typeof data.size === 'number' && data.size > MAX_PREVIEW_BYTES) {
    return {
      path: data.path,
      name: data.name,
      size: data.size,
      htmlUrl: data.html_url || '',
      content: null,
      binary: false,
      tooLarge: true,
      truncated: false,
      rateLimit,
      cached,
    };
  }

  const decodedBuffer = data.content ? Buffer.from(data.content, 'base64') : Buffer.alloc(0);
  // Heuristic check for binary file (contains null byte)
  const isBinary = decodedBuffer.includes(0);
  const text = isBinary ? null : decodedBuffer.toString('utf8');
  const MAX_CHARS = 16000;

  return {
    path: data.path,
    name: data.name,
    size: data.size || decodedBuffer.length,
    htmlUrl: data.html_url || '',
    content: text ? text.slice(0, MAX_CHARS) : null,
    binary: isBinary,
    tooLarge: false,
    truncated: Boolean(text && text.length > MAX_CHARS),
    rateLimit,
    cached,
  };
}

export async function getIssueDetails(owner, repo, issueNumber) {
  const safeOwner = owner.trim();
  const safeRepo = repo.trim();
  const safeNumber = Number.parseInt(issueNumber, 10);

  if (!Number.isInteger(safeNumber) || safeNumber <= 0) {
    throw new GitHubApiError('Invalid GitHub issue number.', {
      status: 400,
      code: 'INVALID_ISSUE_NUMBER',
    });
  }

  const slug = `${safeOwner}/${safeRepo}`;
  const [issueRes, commentsRes] = await Promise.allSettled([
    githubFetch(`/repos/${safeOwner}/${safeRepo}/issues/${safeNumber}`, {
      bucket: 'core',
      cacheKey: `issue:${slug}#${safeNumber}`,
      ttlMs: 2 * 60 * 1000,
    }),
    githubFetch(`/repos/${safeOwner}/${safeRepo}/issues/${safeNumber}/comments?per_page=15`, {
      bucket: 'core',
      cacheKey: `issue-comments:${slug}#${safeNumber}`,
      ttlMs: 2 * 60 * 1000,
    }),
  ]);

  if (issueRes.status === 'rejected') {
    throw issueRes.reason;
  }

  const rawIssue = issueRes.value.data;
  const normalized = normalizeIssue(rawIssue);
  const comments =
    commentsRes.status === 'fulfilled' && Array.isArray(commentsRes.value.data)
      ? commentsRes.value.data.map((comment) => ({
          id: comment.id,
          body: comment.body || '',
          createdAt: comment.created_at,
          updatedAt: comment.updated_at,
          htmlUrl: comment.html_url,
          authorAssociation: comment.author_association || '',
          user: comment.user
            ? {
                login: comment.user.login,
                avatarUrl: comment.user.avatar_url,
                htmlUrl: comment.user.html_url,
              }
            : null,
        }))
      : [];

  return {
    issue: {
      ...normalized,
      milestone: rawIssue.milestone
        ? {
            title: rawIssue.milestone.title,
            htmlUrl: rawIssue.milestone.html_url,
          }
        : null,
      assignees: Array.isArray(rawIssue.assignees)
        ? rawIssue.assignees.map((a) => ({
            login: a.login,
            avatarUrl: a.avatar_url,
            htmlUrl: a.html_url,
          }))
        : [],
      authorAssociation: rawIssue.author_association || '',
      locked: Boolean(rawIssue.locked),
    },
    comments,
    rateLimit: issueRes.value.rateLimit,
    cached: Boolean(issueRes.value.cached),
  };
}

export async function getUserProfile(username) {
  const safeUser = username.trim();
  const { data, rateLimit, cached } = await githubFetch(`/users/${encodeURIComponent(safeUser)}`, {
    bucket: 'core',
    cacheKey: `user:${safeUser.toLowerCase()}`,
    ttlMs: 5 * 60 * 1000,
  });

  return {
    login: data.login,
    name: data.name || data.login,
    avatarUrl: data.avatar_url,
    htmlUrl: data.html_url,
    bio: data.bio || '',
    company: data.company || '',
    location: data.location || '',
    blog: data.blog || '',
    publicRepos: data.public_repos || 0,
    followers: data.followers || 0,
    following: data.following || 0,
    createdAt: data.created_at,
    rateLimit,
    cached,
  };
}

export async function getUserContributions(username) {
  const safeUser = username.trim();
  const [prsRes, issuesRes] = await Promise.all([
    githubFetch(
      `/search/issues?q=${encodeURIComponent(`author:${safeUser} is:pr`)}&sort=updated&order=desc&per_page=20`,
      { bucket: 'search', cacheKey: `user-prs:${safeUser.toLowerCase()}`, ttlMs: 3 * 60 * 1000 }
    ),
    githubFetch(
      `/search/issues?q=${encodeURIComponent(`author:${safeUser} is:issue`)}&sort=updated&order=desc&per_page=20`,
      { bucket: 'search', cacheKey: `user-issues:${safeUser.toLowerCase()}`, ttlMs: 3 * 60 * 1000 }
    ),
  ]);

  return {
    username: safeUser,
    totalPullRequests: prsRes.data.total_count || 0,
    totalIssuesOpened: issuesRes.data.total_count || 0,
    pullRequests: (prsRes.data.items || []).map((item) => ({
      ...normalizeIssue(item),
      merged: Boolean(item.pull_request?.merged_at),
    })),
    issues: (issuesRes.data.items || []).map((item) => normalizeIssue(item)),
    rateLimit: issuesRes.rateLimit || prsRes.rateLimit,
    cached: Boolean(prsRes.cached && issuesRes.cached),
  };
}

export function getApiStatus() {
  return {
    status: 'ok',
    authenticated: Boolean(config.githubToken),
    cacheEntries: cache.size,
    cacheTtlSeconds: Math.round(config.cacheTtlMs / 1000),
    rateLimit: lastRateLimit,
    timestamp: new Date().toISOString(),
  };
}
