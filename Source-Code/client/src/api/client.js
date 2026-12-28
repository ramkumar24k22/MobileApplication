export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', rateLimit = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.rateLimit = rateLimit;
  }
}

const GITHUB_API_BASE = 'https://api.github.com';
const SUPPORTED_LANGUAGES = [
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
const ALLOWED_LABELS = ['good first issue', 'help wanted'];
const SORT_MAP = {
  newest: { sort: 'created', order: 'desc' },
  oldest: { sort: 'created', order: 'asc' },
  recently_updated: { sort: 'updated', order: 'desc' },
  most_commented: { sort: 'comments', order: 'desc' },
  least_commented: { sort: 'comments', order: 'asc' },
  most_reactions: { sort: 'reactions', order: 'desc' },
};

function isStaticGitHubPages() {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('github.io');
}

function decodeBase64Utf8(base64 = '') {
  const clean = String(base64).replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function parseGitHubRateLimit(headers) {
  const limit = Number.parseInt(headers.get('x-ratelimit-limit') || '', 10);
  const remaining = Number.parseInt(headers.get('x-ratelimit-remaining') || '', 10);
  const reset = Number.parseInt(headers.get('x-ratelimit-reset') || '', 10);
  if (Number.isNaN(limit) && Number.isNaN(remaining)) return null;
  return {
    limit: Number.isNaN(limit) ? null : limit,
    remaining: Number.isNaN(remaining) ? null : remaining,
    resetAt: Number.isNaN(reset) ? null : new Date(reset * 1000).toISOString(),
    authenticated: false,
  };
}

async function ghFetch(endpoint, { signal } = {}) {
  const response = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
    signal,
  });
  const rateLimit = parseGitHubRateLimit(response.headers);
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiClientError(
      data?.message || `GitHub API returned HTTP ${response.status}.`,
      {
        status: response.status,
        code: response.status === 403 || response.status === 429 ? 'RATE_LIMIT_EXCEEDED' : 'GITHUB_API_ERROR',
        rateLimit,
      }
    );
  }
  return { data, rateLimit };
}

function normalizeGitHubIssue(item, language = null) {
  const match = (item.repository_url || '').match(/repos\/([^/]+\/[^/]+)$/);
  const fullName = match ? match[1] : '';
  const [owner = '', name = ''] = fullName.split('/');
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
      fullName,
      owner,
      name,
      htmlUrl: fullName ? `https://github.com/${fullName}` : '',
    },
    language: language || null,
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

function extractHighlightsClient(readmeText = '', contributingText = '') {
  const categories = [
    { key: 'setup', label: 'Setup & Installation', pattern: /\b(setup|set up|install|getting started|develop|prerequisite|build|run locally|environment|clone|fork)/i },
    { key: 'standards', label: 'Coding Standards & Style', pattern: /\b(style|lint|format|prettier|eslint|convention|standard|commit|branch|naming|type.?check|code quality)/i },
    { key: 'testing', label: 'Testing Requirements', pattern: /\b(test|pytest|jest|vitest|unit|integration|ci\b|check|coverage|verify)/i },
    { key: 'pr', label: 'Pull Request Workflow', pattern: /\b(pull request|pr\b|submit|review|changelog|issue|contribut)/i },
  ];
  const parseSections = (md, source) => {
    if (!md) return [];
    const lines = md.split(/\r?\n/);
    const sections = [];
    let current = null;
    for (const line of lines) {
      const m = line.match(/^(#{1,4})\s+(.+?)\s*$/);
      if (m) {
        if (current && current.bodyLines.length > 0) sections.push(current);
        current = { heading: m[2].replace(/[`*_]/g, '').trim(), source, bodyLines: [] };
      } else if (current) {
        current.bodyLines.push(line);
      }
    }
    if (current && current.bodyLines.length > 0) sections.push(current);
    return sections;
  };
  const all = [
    ...parseSections(contributingText, 'CONTRIBUTING.md'),
    ...parseSections(readmeText, 'README.md'),
  ];
  const out = {};
  for (const cat of categories) {
    const matched = all.filter((s) => cat.pattern.test(s.heading));
    out[cat.key] = {
      label: cat.label,
      sections: matched.slice(0, 3).map((s) => ({
        heading: s.heading,
        source: s.source,
        excerpt: s.bodyLines.join('\n').trim().slice(0, 750),
      })),
    };
  }
  return out;
}

async function requestJson(url, { signal } = {}) {
  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    throw new ApiClientError(
      'Cannot connect to the FirstPR backend server. Ensure the Express server is running on port 5000.',
      { status: 0, code: 'SERVER_UNREACHABLE' }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiClientError(
      payload?.error || `Request failed with status ${response.status}.`,
      {
        status: response.status,
        code: payload?.code || 'API_ERROR',
        rateLimit: payload?.rateLimit || null,
      }
    );
  }

  return payload;
}

export function fetchHealth(options) {
  if (isStaticGitHubPages()) {
    return Promise.resolve({
      status: 'ok',
      authenticated: false,
      mode: 'github-pages-direct',
      rateLimit: {},
    });
  }
  return requestJson('/api/health', options);
}

export function fetchLanguages(options) {
  if (isStaticGitHubPages()) {
    return Promise.resolve({ languages: SUPPORTED_LANGUAGES, labels: ALLOWED_LABELS });
  }
  return requestJson('/api/issues/languages', options);
}

export async function fetchIssueStats(languages = [], options = {}) {
  if (isStaticGitHubPages()) {
    const langQ = languages.length === 1 ? ` language:"${languages[0]}"` : '';
    const [gfi, hw] = await Promise.all([
      ghFetch(`/search/issues?q=${encodeURIComponent(`is:issue is:open archived:false label:"good first issue"${langQ}`)}&per_page=1`, options),
      ghFetch(`/search/issues?q=${encodeURIComponent(`is:issue is:open archived:false label:"help wanted"${langQ}`)}&per_page=1`, options),
    ]);
    return {
      goodFirstIssueCount: gfi.data.total_count || 0,
      helpWantedCount: hw.data.total_count || 0,
      languageFilter: languages.length === 1 ? languages[0] : null,
      rateLimit: hw.rateLimit || gfi.rateLimit,
    };
  }
  const params = new URLSearchParams();
  if (languages.length > 0) {
    params.set('languages', languages.join(','));
  }
  const qs = params.toString();
  return requestJson(`/api/issues/stats${qs ? `?${qs}` : ''}`, options);
}

export async function fetchIssues(
  {
    query = '',
    languages = [],
    labels = ['good first issue', 'help wanted'],
    state = 'open',
    sort = 'newest',
    unassignedOnly = false,
    page = 1,
    perPage = 12,
    labelMode = 'or',
  } = {},
  options = {}
) {
  if (isStaticGitHubPages()) {
    const sortCfg = SORT_MAP[sort] || SORT_MAP.newest;
    const parts = ['is:issue', state === 'closed' ? 'is:closed' : 'is:open', 'archived:false'];
    if (query.trim()) parts.push(query.trim());
    const targetLabels = labels.length > 0 ? labels : ['good first issue'];
    parts.push(`label:"${targetLabels[0]}"`);
    if (languages.length === 1) parts.push(`language:"${languages[0]}"`);
    if (unassignedOnly) parts.push('no:assignee');
    const q = parts.join(' ');
    const qs = new URLSearchParams({
      q,
      sort: sortCfg.sort,
      order: sortCfg.order,
      page: String(page),
      per_page: String(perPage),
    });
    const { data, rateLimit } = await ghFetch(`/search/issues?${qs.toString()}`, options);
    const totalCount = data.total_count || 0;
    const accessibleTotal = Math.min(totalCount, 1000);
    return {
      items: (data.items || []).map((i) => normalizeGitHubIssue(i, languages[0] || null)),
      totalCount,
      accessibleTotal,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(accessibleTotal / perPage)),
      rateLimit,
    };
  }

  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (languages.length > 0) params.set('languages', languages.join(','));
  if (labels.length > 0) params.set('labels', labels.join(','));
  params.set('state', state);
  params.set('sort', sort);
  params.set('labelMode', labelMode);
  if (unassignedOnly) params.set('unassigned', 'true');
  params.set('page', String(page));
  params.set('perPage', String(perPage));

  return requestJson(`/api/issues?${params.toString()}`, options);
}

export async function fetchRepositoryGuide(owner, repo, options = {}) {
  if (isStaticGitHubPages()) {
    const slug = `${owner}/${repo}`;
    const [repoRes, langsRes, issuesRes, readmeRes, contribRes] = await Promise.allSettled([
      ghFetch(`/repos/${owner}/${repo}`, options),
      ghFetch(`/repos/${owner}/${repo}/languages`, options),
      ghFetch(`/search/issues?q=${encodeURIComponent(`repo:${slug} is:issue is:open label:"good first issue"`)}&per_page=6&sort=updated&order=desc`, options),
      ghFetch(`/repos/${owner}/${repo}/readme`, options),
      ghFetch(`/repos/${owner}/${repo}/contents/CONTRIBUTING.md`, options),
    ]);
    if (repoRes.status === 'rejected') throw repoRes.reason;
    const r = repoRes.value.data;
    const readmeText =
      readmeRes.status === 'fulfilled' && readmeRes.value.data?.content
        ? decodeBase64Utf8(readmeRes.value.data.content)
        : '';
    const contribText =
      contribRes.status === 'fulfilled' && contribRes.value.data?.content
        ? decodeBase64Utf8(contribRes.value.data.content)
        : '';
    return {
      fullName: r.full_name,
      owner: r.owner?.login || owner,
      name: r.name,
      avatarUrl: r.owner?.avatar_url || '',
      description: r.description || '',
      htmlUrl: r.html_url,
      homepage: r.homepage || '',
      stars: r.stargazers_count || 0,
      forks: r.forks_count || 0,
      openIssues: r.open_issues_count || 0,
      defaultBranch: r.default_branch || 'main',
      license: r.license?.spdx_id || r.license?.name || null,
      primaryLanguage: r.language || null,
      topics: Array.isArray(r.topics) ? r.topics : [],
      updatedAt: r.updated_at,
      languages: langsRes.status === 'fulfilled' ? langsRes.value.data : {},
      hasContributingGuide: Boolean(contribText),
      contributingPath: contribText ? 'CONTRIBUTING.md' : null,
      contributingUrl: contribRes.status === 'fulfilled' ? contribRes.value.data?.html_url || null : null,
      contributingSnippet: contribText.slice(0, 12000),
      readmeUrl: readmeRes.status === 'fulfilled' ? readmeRes.value.data?.html_url || '' : '',
      readmeSnippet: readmeText.slice(0, 12000),
      contributionHighlights: extractHighlightsClient(readmeText, contribText),
      goodFirstIssues:
        issuesRes.status === 'fulfilled'
          ? (issuesRes.value.data.items || []).map((i) => normalizeGitHubIssue(i, r.language))
          : [],
      rateLimit: repoRes.value.rateLimit,
    };
  }

  return requestJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    options
  );
}

export async function fetchRepositoryTree(owner, repo, ref = '', options = {}) {
  if (isStaticGitHubPages()) {
    let branch = ref;
    if (!branch) {
      const repoRes = await ghFetch(`/repos/${owner}/${repo}`, options);
      branch = repoRes.data?.default_branch || 'main';
    }
    const { data, rateLimit } = await ghFetch(
      `/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      options
    );
    const raw = Array.isArray(data?.tree) ? data.tree : [];
    const limited = raw
      .filter((e) => e && e.path && (e.type === 'tree' || e.type === 'blob'))
      .sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path))
      .slice(0, 500)
      .map((e) => ({ path: e.path, type: e.type === 'tree' ? 'dir' : 'file', size: e.size ?? null }));
    return {
      fullName: `${owner}/${repo}`,
      owner,
      repo,
      branch,
      truncated: Boolean(data?.truncated) || raw.length > 500,
      totalEntries: raw.length,
      shownEntries: limited.length,
      tree: limited,
      rateLimit,
    };
  }

  const qs = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  return requestJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree${qs}`,
    options
  );
}

export async function fetchRepositoryFile(owner, repo, filePath, ref = '', options = {}) {
  if (isStaticGitHubPages()) {
    const encoded = filePath.split('/').map(encodeURIComponent).join('/');
    const qs = ref ? `?ref=${encodeURIComponent(ref)}` : '';
    const { data, rateLimit } = await ghFetch(`/repos/${owner}/${repo}/contents/${encoded}${qs}`, options);
    const text = data.content ? decodeBase64Utf8(data.content) : '';
    return {
      path: data.path,
      name: data.name,
      size: data.size || text.length,
      htmlUrl: data.html_url || '',
      content: text.slice(0, 16000),
      binary: false,
      tooLarge: (data.size || 0) > 64 * 1024,
      truncated: text.length > 16000,
      rateLimit,
    };
  }

  const params = new URLSearchParams({ path: filePath });
  if (ref) params.set('ref', ref);
  return requestJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/file?${params.toString()}`,
    options
  );
}

export async function fetchIssueDetails(owner, repo, number, options = {}) {
  if (isStaticGitHubPages()) {
    const [issueRes, commentsRes] = await Promise.allSettled([
      ghFetch(`/repos/${owner}/${repo}/issues/${number}`, options),
      ghFetch(`/repos/${owner}/${repo}/issues/${number}/comments?per_page=15`, options),
    ]);
    if (issueRes.status === 'rejected') throw issueRes.reason;
    const raw = issueRes.value.data;
    return {
      issue: {
        ...normalizeGitHubIssue(raw),
        milestone: raw.milestone ? { title: raw.milestone.title, htmlUrl: raw.milestone.html_url } : null,
        assignees: (raw.assignees || []).map((a) => ({
          login: a.login,
          avatarUrl: a.avatar_url,
          htmlUrl: a.html_url,
        })),
      },
      comments:
        commentsRes.status === 'fulfilled' && Array.isArray(commentsRes.value.data)
          ? commentsRes.value.data.map((c) => ({
              id: c.id,
              body: c.body || '',
              createdAt: c.created_at,
              htmlUrl: c.html_url,
              authorAssociation: c.author_association || '',
              user: c.user
                ? { login: c.user.login, avatarUrl: c.user.avatar_url, htmlUrl: c.user.html_url }
                : null,
            }))
          : [],
      rateLimit: issueRes.value.rateLimit,
    };
  }

  return requestJson(
    `/api/issues/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(number)}`,
    options
  );
}

export async function fetchGitHubUser(username, options = {}) {
  if (isStaticGitHubPages()) {
    const { data, rateLimit } = await ghFetch(`/users/${encodeURIComponent(username.trim())}`, options);
    return {
      login: data.login,
      name: data.name || data.login,
      avatarUrl: data.avatar_url,
      htmlUrl: data.html_url,
      bio: data.bio || '',
      publicRepos: data.public_repos || 0,
      followers: data.followers || 0,
      following: data.following || 0,
      rateLimit,
    };
  }
  return requestJson(`/api/users/${encodeURIComponent(username.trim())}`, options);
}

export async function fetchUserContributions(username, options = {}) {
  if (isStaticGitHubPages()) {
    const clean = username.trim();
    const [prs, issues] = await Promise.all([
      ghFetch(`/search/issues?q=${encodeURIComponent(`author:${clean} is:pr`)}&sort=updated&order=desc&per_page=20`, options),
      ghFetch(`/search/issues?q=${encodeURIComponent(`author:${clean} is:issue`)}&sort=updated&order=desc&per_page=20`, options),
    ]);
    return {
      username: clean,
      totalPullRequests: prs.data.total_count || 0,
      totalIssuesOpened: issues.data.total_count || 0,
      pullRequests: (prs.data.items || []).map((i) => ({
        ...normalizeGitHubIssue(i),
        merged: Boolean(i.pull_request?.merged_at),
      })),
      issues: (issues.data.items || []).map((i) => normalizeGitHubIssue(i)),
      rateLimit: issues.rateLimit || prs.rateLimit,
    };
  }
  return requestJson(
    `/api/users/${encodeURIComponent(username.trim())}/contributions`,
    options
  );
}
