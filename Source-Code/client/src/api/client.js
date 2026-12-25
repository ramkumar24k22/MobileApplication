export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'NETWORK_ERROR', rateLimit = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.rateLimit = rateLimit;
  }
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
  return requestJson('/api/health', options);
}

export function fetchLanguages(options) {
  return requestJson('/api/issues/languages', options);
}

export function fetchIssueStats(languages = [], options = {}) {
  const params = new URLSearchParams();
  if (languages.length > 0) {
    params.set('languages', languages.join(','));
  }
  const qs = params.toString();
  return requestJson(`/api/issues/stats${qs ? `?${qs}` : ''}`, options);
}

export function fetchIssues(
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

export function fetchRepositoryGuide(owner, repo, options = {}) {
  return requestJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    options
  );
}

export function fetchRepositoryTree(owner, repo, ref = '', options = {}) {
  const qs = ref ? `?ref=${encodeURIComponent(ref)}` : '';
  return requestJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/tree${qs}`,
    options
  );
}

export function fetchRepositoryFile(owner, repo, filePath, ref = '', options = {}) {
  const params = new URLSearchParams({ path: filePath });
  if (ref) params.set('ref', ref);
  return requestJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/file?${params.toString()}`,
    options
  );
}

export function fetchIssueDetails(owner, repo, number, options = {}) {
  return requestJson(
    `/api/issues/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(number)}`,
    options
  );
}

export function fetchGitHubUser(username, options = {}) {
  return requestJson(`/api/users/${encodeURIComponent(username.trim())}`, options);
}

export function fetchUserContributions(username, options = {}) {
  return requestJson(
    `/api/users/${encodeURIComponent(username.trim())}/contributions`,
    options
  );
}
