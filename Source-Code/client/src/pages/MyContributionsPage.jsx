import React, { useState, useEffect, useCallback } from 'react';
import {
  Bookmark,
  Trash2,
  ExternalLink,
  GitPullRequest,
  AlertCircle,
  Search,
  RefreshCw,
  BookOpen,
  Eye,
} from 'lucide-react';
import { fetchUserContributions } from '../api/client.js';
import { SAVED_STATUS_OPTIONS } from '../data/guides.js';
import { formatRelativeTime } from '../utils/format.js';
import { LoadingSpinner } from '../components/LoadingState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function MyContributionsPage({
  savedIssues,
  onUpdateSavedIssue,
  onRemoveSavedIssue,
  onInspectIssue,
  onOpenRepoGuide,
  onNavigate,
  githubUsername,
  onRateLimit,
}) {
  const [activeTab, setActiveTab] = useState('saved');
  const [statusFilter, setStatusFilter] = useState('all');

  const [usernameInput, setUsernameInput] = useState(githubUsername || '');
  const [contribData, setContribData] = useState(null);
  const [loadingContribs, setLoadingContribs] = useState(false);
  const [contribError, setContribError] = useState(null);

  useEffect(() => {
    if (githubUsername && !usernameInput) {
      setUsernameInput(githubUsername);
    }
  }, [githubUsername]);

  const loadGitHubContributions = useCallback(async (user) => {
    const clean = (user || '').trim();
    if (!clean) return;
    setLoadingContribs(true);
    setContribError(null);
    try {
      const data = await fetchUserContributions(clean);
      setContribData(data);
      if (data.rateLimit) onRateLimit?.(data.rateLimit);
    } catch (err) {
      setContribError(err);
      setContribData(null);
    } finally {
      setLoadingContribs(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'github' && githubUsername && !contribData && !loadingContribs && !contribError) {
      loadGitHubContributions(githubUsername);
    }
  }, [activeTab, githubUsername, contribData, loadingContribs, contribError, loadGitHubContributions]);

  const filteredSaved =
    statusFilter === 'all'
      ? savedIssues
      : savedIssues.filter((item) => (item.trackingStatus || 'bookmarked') === statusFilter);

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#21262d]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'saved'
                ? 'border-[#f78166] text-[#e6edf3]'
                : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Bookmark className="h-4 w-4" />
            Saved Issues
            <span className="rounded-full bg-[#21262d] px-2 py-0.5 text-xs text-[#e6edf3]">
              {savedIssues.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('github')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === 'github'
                ? 'border-[#f78166] text-[#e6edf3]'
                : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <GitPullRequest className="h-4 w-4" />
            Live GitHub Activity
          </button>
        </div>
      </div>

      {/* SAVED ISSUES TAB */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          {savedIssues.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  statusFilter === 'all'
                    ? 'border-[#388bfd] bg-[#1f6feb]/20 text-[#e6edf3]'
                    : 'border-[#30363d] bg-[#161b22] text-[#8b949e] hover:text-[#e6edf3]'
                }`}
              >
                All ({savedIssues.length})
              </button>
              {SAVED_STATUS_OPTIONS.map((opt) => {
                const count = savedIssues.filter(
                  (i) => (i.trackingStatus || 'bookmarked') === opt.value
                ).length;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatusFilter(opt.value)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      statusFilter === opt.value
                        ? 'border-[#388bfd] bg-[#1f6feb]/20 text-[#e6edf3]'
                        : 'border-[#30363d] bg-[#161b22] text-[#8b949e] hover:text-[#e6edf3]'
                    }`}
                  >
                    {opt.label} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {savedIssues.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved issues yet"
              description="Click the bookmark button on any issue in Explore Issues to save it here, track your progress, and keep personal notes in localStorage."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="rounded-md bg-[#238636] px-4 py-2 text-xs font-medium text-white hover:bg-[#2ea043]"
                >
                  Explore Issues
                </button>
              }
            />
          ) : filteredSaved.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved issues in this status"
              description="Switch the filter back to All to see your other bookmarked issues."
            />
          ) : (
            <div className="space-y-3">
              {filteredSaved.map((item) => {
                const status = item.trackingStatus || 'bookmarked';
                return (
                  <article
                    key={item.id}
                    className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2 text-xs text-[#8b949e] mb-1">
                          <span className="font-mono text-[#58a6ff]">
                            {item.repository?.fullName}
                          </span>
                          <span>#{item.number}</span>
                          {item.savedAt && (
                            <span className="text-[#6e7681]">
                              Saved {formatRelativeTime(item.savedAt)}
                            </span>
                          )}
                        </div>
                        <a
                          href={item.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-base font-semibold text-[#e6edf3] hover:text-[#58a6ff] hover:underline"
                        >
                          {item.title}
                        </a>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={status}
                          onChange={(e) =>
                            onUpdateSavedIssue(item.id, { trackingStatus: e.target.value })
                          }
                          aria-label="Issue tracking status"
                          className="rounded-md border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#e6edf3] focus:border-[#58a6ff] focus:outline-none"
                        >
                          {SAVED_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {onInspectIssue && (
                          <button
                            type="button"
                            onClick={() => onInspectIssue(item)}
                            title="Open Issue Details & Step Guide"
                            className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenRepoGuide(item.repository?.fullName)}
                          title="Open Project Guide"
                          className="rounded-md border border-[#30363d] bg-[#0d1117] p-1.5 text-[#8b949e] hover:text-[#e6edf3]"
                        >
                          <BookOpen className="h-4 w-4" />
                        </button>
                        <a
                          href={item.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open on GitHub"
                          className="rounded-md border border-[#30363d] bg-[#0d1117] p-1.5 text-[#8b949e] hover:text-[#58a6ff]"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onRemoveSavedIssue(item.id)}
                          title="Remove saved issue"
                          className="rounded-md border border-[#30363d] bg-[#0d1117] p-1.5 text-[#8b949e] hover:text-[#f85149]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={item.notes || ''}
                      onChange={(e) => onUpdateSavedIssue(item.id, { notes: e.target.value })}
                      placeholder="Add personal notes, reproduction steps, or PR link (saved in localStorage)..."
                      rows={2}
                      className="w-full rounded-md border border-[#21262d] bg-[#0d1117] px-3 py-2 text-xs text-[#c9d1d9] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none resize-y"
                    />
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LIVE GITHUB ACTIVITY TAB */}
      {activeTab === 'github' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadGitHubContributions(usernameInput);
            }}
            className="flex flex-col sm:flex-row gap-2.5 rounded-lg border border-[#30363d] bg-[#161b22] p-4"
          >
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#6e7681] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Enter a GitHub username to fetch real PRs & issues"
                className="w-full rounded-md border border-[#30363d] bg-[#0d1117] pl-9 pr-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loadingContribs || !usernameInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#238636] px-4 py-2 text-sm font-medium text-white hover:bg-[#2ea043] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loadingContribs ? 'animate-spin' : ''}`} />
              Load Contributions
            </button>
          </form>

          {loadingContribs && <LoadingSpinner label="Loading live GitHub pull requests and issues…" />}

          {!loadingContribs && contribError && (
            <ErrorState
              title="Could not fetch GitHub contributions"
              error={contribError}
              onRetry={() => loadGitHubContributions(usernameInput)}
            />
          )}

          {!loadingContribs && !contribError && !contribData && (
            <EmptyState
              icon={GitPullRequest}
              title="Look up real GitHub activity"
              description="Enter your GitHub username above (or save it in Profile) to pull your real public pull requests and opened issues directly from GitHub."
            />
          )}

          {!loadingContribs && contribData && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
                  <div className="flex items-center gap-2 text-xs text-[#8b949e]">
                    <GitPullRequest className="h-4 w-4 text-[#a371f7]" />
                    Total Public Pull Requests (@{contribData.username})
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-[#e6edf3]">
                    {contribData.totalPullRequests.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
                  <div className="flex items-center gap-2 text-xs text-[#8b949e]">
                    <AlertCircle className="h-4 w-4 text-[#3fb950]" />
                    Total Public Issues Opened (@{contribData.username})
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-[#e6edf3]">
                    {contribData.totalIssuesOpened.toLocaleString()}
                  </div>
                </div>
              </div>

              <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#e6edf3]">
                  Recent Pull Requests
                </h3>
                {contribData.pullRequests.length === 0 ? (
                  <p className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 text-xs text-[#8b949e]">
                    No public pull requests found for @{contribData.username}.
                  </p>
                ) : (
                  <div className="divide-y divide-[#21262d] rounded-lg border border-[#30363d] bg-[#161b22]">
                    {contribData.pullRequests.map((pr) => (
                      <div key={pr.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0">
                          <a
                            href={pr.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-[#e6edf3] hover:text-[#58a6ff] hover:underline block truncate"
                          >
                            {pr.title}
                          </a>
                          <div className="mt-0.5 text-xs text-[#8b949e] font-mono">
                            {pr.repository?.fullName} #{pr.number} · {formatRelativeTime(pr.updatedAt)}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            pr.merged
                              ? 'border-[#a371f7]/40 bg-[#a371f7]/15 text-[#a371f7]'
                              : pr.state === 'open'
                              ? 'border-[#2ea043]/40 bg-[#238636]/20 text-[#3fb950]'
                              : 'border-[#f85149]/40 bg-[#f85149]/15 text-[#f85149]'
                          }`}
                        >
                          {pr.merged ? 'Merged' : pr.state}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-2.5">
                <h3 className="text-sm font-semibold text-[#e6edf3]">
                  Recent Opened Issues
                </h3>
                {contribData.issues.length === 0 ? (
                  <p className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 text-xs text-[#8b949e]">
                    No public issues opened by @{contribData.username}.
                  </p>
                ) : (
                  <div className="divide-y divide-[#21262d] rounded-lg border border-[#30363d] bg-[#161b22]">
                    {contribData.issues.map((issue) => (
                      <div key={issue.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0">
                          <a
                            href={issue.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-[#e6edf3] hover:text-[#58a6ff] hover:underline block truncate"
                          >
                            {issue.title}
                          </a>
                          <div className="mt-0.5 text-xs text-[#8b949e] font-mono">
                            {issue.repository?.fullName} #{issue.number} · {formatRelativeTime(issue.updatedAt)}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            issue.state === 'open'
                              ? 'border-[#2ea043]/40 bg-[#238636]/20 text-[#3fb950]'
                              : 'border-[#30363d] bg-[#21262d] text-[#8b949e]'
                          }`}
                        >
                          {issue.state}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
