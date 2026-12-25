import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Star,
  GitFork,
  AlertCircle,
  Scale,
  ExternalLink,
  CheckCircle2,
  XCircle,
  BookOpen,
  FileText,
  FolderTree,
} from 'lucide-react';
import { fetchRepositoryGuide, fetchRepositoryTree } from '../api/client.js';
import { parseRepoSlug, formatNumber, formatRelativeTime } from '../utils/format.js';
import { LANGUAGE_COLORS, PROJECT_GUIDE_CHECKLIST } from '../data/guides.js';
import { LoadingSpinner } from '../components/LoadingState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import IssueCard from '../components/IssueCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import DirectoryTree from '../components/DirectoryTree.jsx';
import SafeMarkdownViewer from '../components/SafeMarkdownViewer.jsx';

export default function ProjectGuidePage({
  initialRepoSlug = '',
  savedIssues = [],
  savedIds,
  onToggleSave,
  onInspectIssue,
  onRateLimit,
}) {
  const [input, setInput] = useState(initialRepoSlug);
  const [guide, setGuide] = useState(null);
  const [treeData, setTreeData] = useState(null);
  const [loadingTree, setLoadingTree] = useState(false);
  const [treeError, setTreeError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeDocTab, setActiveDocTab] = useState('readme');

  const inspectRepository = useCallback(async (rawSlug) => {
    const parsed = parseRepoSlug(rawSlug);
    if (!parsed) {
      setError({
        message: 'Enter a valid GitHub repository in owner/repo format (e.g., facebook/react) or paste its GitHub URL.',
      });
      return;
    }

    setInput(`${parsed.owner}/${parsed.repo}`);
    setLoading(true);
    setError(null);
    setGuide(null);
    setTreeData(null);
    setTreeError(null);
    setLoadingTree(true);

    try {
      const [guideRes, treeRes] = await Promise.allSettled([
        fetchRepositoryGuide(parsed.owner, parsed.repo),
        fetchRepositoryTree(parsed.owner, parsed.repo),
      ]);

      if (guideRes.status === 'rejected') {
        throw guideRes.reason;
      }

      setGuide(guideRes.value);
      setActiveDocTab('readme');
      if (guideRes.value.rateLimit) onRateLimit?.(guideRes.value.rateLimit);

      if (treeRes.status === 'fulfilled') {
        setTreeData(treeRes.value);
      } else {
        setTreeError(treeRes.reason);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setLoadingTree(false);
    }
  }, []);

  useEffect(() => {
    if (initialRepoSlug) {
      inspectRepository(initialRepoSlug);
    }
  }, [initialRepoSlug, inspectRepository]);

  const handleSubmit = (e) => {
    e.preventDefault();
    inspectRepository(input);
  };

  // Deduplicate repositories from user's saved issues for quick access
  const savedRepos = Array.from(
    new Set(savedIssues.map((i) => i.repository?.fullName).filter(Boolean))
  ).slice(0, 6);

  const totalBytes = guide?.languages
    ? Object.values(guide.languages).reduce((sum, n) => sum + n, 0)
    : 0;

  const readinessChecks = guide
    ? {
        license: Boolean(guide.license),
        contributing: guide.hasContributingGuide,
        activity:
          Date.now() - new Date(guide.updatedAt).getTime() < 1000 * 60 * 60 * 24 * 90,
        gfi: guide.goodFirstIssues?.length > 0,
      }
    : {};

  return (
    <div className="space-y-6">
      {/* Search Repository Form */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#e6edf3]">
            Repository Onboarding Guide
          </h2>
          <p className="mt-1 text-sm text-[#8b949e]">
            Inspect any public GitHub repository live to check its license, language breakdown, contributing docs, README, and open beginner issues.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#6e7681] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter owner/repo or GitHub URL (e.g., vercel/next.js)"
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] pl-9 pr-3 py-2 text-sm text-[#e6edf3] font-mono placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#238636] px-5 py-2 text-sm font-medium text-white hover:bg-[#2ea043] disabled:opacity-50"
          >
            <BookOpen className="h-4 w-4" />
            Analyze Repo
          </button>
        </form>

        {savedRepos.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#8b949e]">From your saved issues:</span>
            {savedRepos.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => inspectRepository(slug)}
                className="rounded-full border border-[#30363d] bg-[#0d1117] px-2.5 py-1 font-mono text-[#58a6ff] hover:border-[#58a6ff] transition-colors"
              >
                {slug}
              </button>
            ))}
          </div>
        )}
      </section>

      {loading && <LoadingSpinner label="Fetching repository guide from GitHub REST API…" />}

      {!loading && error && (
        <ErrorState
          title="Could not analyze repository"
          error={error}
          onRetry={input.trim() ? () => inspectRepository(input) : undefined}
        />
      )}

      {!loading && !error && !guide && (
        <EmptyState
          icon={BookOpen}
          title="Enter a GitHub repository to inspect"
          description="Click “Guide” on any issue card in Explore Issues, or paste any public repository name like owner/repo above to load its real documentation and contributor readiness."
        />
      )}

      {!loading && guide && (
        <div className="space-y-6">
          {/* Repo Overview Card */}
          <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                {guide.avatarUrl && (
                  <img
                    src={guide.avatarUrl}
                    alt={guide.owner}
                    className="h-12 w-12 rounded-lg border border-[#30363d] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="text-xl font-bold font-mono text-[#e6edf3] break-all">
                    {guide.fullName}
                  </h3>
                  <p className="mt-1 text-sm text-[#8b949e]">
                    {guide.description || 'No description provided on GitHub.'}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#8b949e]">
                    <span>Default branch: <code className="font-mono text-[#e6edf3]">{guide.defaultBranch}</code></span>
                    <span>Updated {formatRelativeTime(guide.updatedAt)}</span>
                  </div>
                </div>
              </div>

              <a
                href={guide.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3.5 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
              >
                Open on GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="rounded-md border border-[#21262d] bg-[#0d1117] p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#8b949e]">
                  <Star className="h-3.5 w-3.5 text-[#d29922]" /> Stars
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[#e6edf3]">
                  {formatNumber(guide.stars)}
                </div>
              </div>
              <div className="rounded-md border border-[#21262d] bg-[#0d1117] p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#8b949e]">
                  <GitFork className="h-3.5 w-3.5 text-[#58a6ff]" /> Forks
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[#e6edf3]">
                  {formatNumber(guide.forks)}
                </div>
              </div>
              <div className="rounded-md border border-[#21262d] bg-[#0d1117] p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#8b949e]">
                  <AlertCircle className="h-3.5 w-3.5 text-[#3fb950]" /> Open Issues
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[#e6edf3]">
                  {formatNumber(guide.openIssues)}
                </div>
              </div>
              <div className="rounded-md border border-[#21262d] bg-[#0d1117] p-3">
                <div className="flex items-center gap-1.5 text-xs text-[#8b949e]">
                  <Scale className="h-3.5 w-3.5 text-[#a371f7]" /> License
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#e6edf3] truncate">
                  {guide.license || 'Not specified'}
                </div>
              </div>
            </div>

            {/* Language Breakdown */}
            {totalBytes > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-medium text-[#8b949e]">Language Breakdown</div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#21262d]">
                  {Object.entries(guide.languages)
                    .slice(0, 6)
                    .map(([lang, bytes]) => {
                      const pct = (bytes / totalBytes) * 100;
                      return (
                        <div
                          key={lang}
                          style={{
                            width: `${pct}%`,
                            backgroundColor: LANGUAGE_COLORS[lang] || '#8b949e',
                          }}
                          title={`${lang}: ${pct.toFixed(1)}%`}
                        />
                      );
                    })}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {Object.entries(guide.languages)
                    .slice(0, 6)
                    .map(([lang, bytes]) => {
                      const pct = (bytes / totalBytes) * 100;
                      return (
                        <span key={lang} className="inline-flex items-center gap-1.5 text-[#c9d1d9]">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: LANGUAGE_COLORS[lang] || '#8b949e' }}
                          />
                          {lang}
                          <span className="text-[#6e7681] font-mono">{pct.toFixed(1)}%</span>
                        </span>
                      );
                    })}
                </div>
              </div>
            )}
          </section>

          {/* Contributor Readiness Checklist */}
          <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#e6edf3]">
              Contributor Readiness Checklist
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {PROJECT_GUIDE_CHECKLIST.map((item) => {
                const passed = readinessChecks[item.id];
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2.5 rounded-md border p-3 ${
                      passed
                        ? 'border-[#2ea043]/40 bg-[#238636]/10'
                        : 'border-[#30363d] bg-[#0d1117]'
                    }`}
                  >
                    {passed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#3fb950] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#8b949e] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-xs font-semibold text-[#e6edf3]">{item.label}</div>
                      <div className="text-[11px] text-[#8b949e] mt-0.5">{item.description}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Directory Tree */}
          <section className="space-y-3">
            <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#e6edf3]">
              <FolderTree className="h-4 w-4 text-[#58a6ff]" />
              Repository Directory Structure
            </h3>
            {loadingTree && <LoadingSpinner label="Loading repository tree…" />}
            {!loadingTree && treeError && (
              <ErrorState title="Could not load directory tree" error={treeError} />
            )}
            {!loadingTree && !treeError && treeData && (
              <DirectoryTree
                owner={guide.owner}
                repo={guide.name}
                branch={treeData.branch}
                entries={treeData.tree}
                truncated={treeData.truncated}
                totalEntries={treeData.totalEntries}
              />
            )}
          </section>

          {/* README / CONTRIBUTING preview */}
          <section className="rounded-lg border border-[#30363d] bg-[#161b22] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#21262d] bg-[#0d1117] px-4">
              <div className="flex items-center gap-1 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setActiveDocTab('readme')}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeDocTab === 'readme'
                      ? 'border-[#f78166] text-[#e6edf3]'
                      : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  README.md
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocTab('contributing')}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeDocTab === 'contributing'
                      ? 'border-[#f78166] text-[#e6edf3]'
                      : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {guide.contributingPath || 'CONTRIBUTING.md'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocTab('guidelines')}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeDocTab === 'guidelines'
                      ? 'border-[#f78166] text-[#e6edf3]'
                      : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Project Guidelines
                </button>
              </div>
              {activeDocTab === 'readme' && guide.readmeUrl && (
                <a
                  href={guide.readmeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#58a6ff] hover:underline shrink-0"
                >
                  Full README ↗
                </a>
              )}
              {activeDocTab === 'contributing' && guide.contributingUrl && (
                <a
                  href={guide.contributingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#58a6ff] hover:underline shrink-0"
                >
                  Full Guide ↗
                </a>
              )}
            </div>

            <div className="p-5 max-h-[500px] overflow-y-auto">
              {activeDocTab === 'readme' && (
                <SafeMarkdownViewer
                  content={guide.readmeSnippet}
                  emptyMessage="No README.md found for this repository."
                />
              )}
              {activeDocTab === 'contributing' && (
                <SafeMarkdownViewer
                  content={guide.contributingSnippet}
                  emptyMessage="No CONTRIBUTING.md file was detected in root, .github/, or docs/. Check the repository README on GitHub."
                />
              )}
              {activeDocTab === 'guidelines' && (
                <div className="space-y-4">
                  {Object.entries(guide.contributionHighlights || {}).map(([key, group]) => (
                    <div
                      key={key}
                      className="rounded-md border border-[#30363d] bg-[#0d1117] p-3.5 space-y-2"
                    >
                      <h4 className="text-xs font-semibold text-[#e6edf3]">{group.label}</h4>
                      {group.sections?.length > 0 ? (
                        group.sections.map((sec, i) => (
                          <div key={`${sec.heading}-${i}`} className="space-y-1">
                            <div className="text-xs text-[#58a6ff] font-medium">
                              {sec.heading}{' '}
                              <span className="text-[10px] text-[#8b949e] font-mono">
                                ({sec.source})
                              </span>
                            </div>
                            <SafeMarkdownViewer content={sec.excerpt} />
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-[#8b949e]">
                          No dedicated section found for {group.label.toLowerCase()}.
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Repository Beginner Issues */}
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-[#e6edf3]">
              Open &ldquo;good first issue&rdquo; Tasks in {guide.name}
            </h3>
            {guide.goodFirstIssues?.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {guide.goodFirstIssues.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    isSaved={savedIds.has(issue.id)}
                    onToggleSave={onToggleSave}
                    onInspect={onInspectIssue}
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 text-sm text-[#8b949e]">
                No open issues labelled <code className="font-mono">good first issue</code> were found in this repository right now.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
