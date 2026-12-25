import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  ExternalLink,
  Bookmark,
  GitBranch,
  Star,
  GitFork,
  Scale,
  AlertCircle,
  MessageSquare,
  ThumbsUp,
  Clock,
  FolderTree,
  FileText,
  BookOpen,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Terminal,
  GitPullRequest,
  RotateCcw,
  User,
  Wrench,
  Code2,
  FlaskConical,
  RefreshCw,
} from 'lucide-react';
import {
  fetchIssueDetails,
  fetchRepositoryGuide,
  fetchRepositoryTree,
} from '../api/client.js';
import {
  formatRelativeTime,
  formatNumber,
  getReadableTextColor,
  normalizeHex,
} from '../utils/format.js';
import { LANGUAGE_COLORS } from '../data/guides.js';
import { buildDynamicGitCommands } from '../utils/repoExplanations.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import SafeMarkdownViewer from '../components/SafeMarkdownViewer.jsx';
import DirectoryTree from '../components/DirectoryTree.jsx';
import { LoadingSpinner } from '../components/LoadingState.jsx';
import ErrorState from '../components/ErrorState.jsx';

const CHECKLIST_GROUPS = [
  {
    id: 'setup',
    title: 'Setup',
    icon: Wrench,
    accent: 'text-[#58a6ff]',
    items: [
      { id: 'setup-fork', label: 'Forked the repository to my GitHub account' },
      { id: 'setup-clone', label: 'Cloned my fork and configured the upstream remote' },
      { id: 'setup-deps', label: 'Installed dependencies and verified the project runs locally' },
      { id: 'setup-readme', label: 'Read README.md and repository setup instructions' },
    ],
  },
  {
    id: 'standards',
    title: 'Coding Standards',
    icon: Code2,
    accent: 'text-[#a371f7]',
    items: [
      { id: 'std-contributing', label: 'Reviewed CONTRIBUTING.md style and branch conventions' },
      { id: 'std-minimal', label: 'Kept edits minimal and focused only on this issue' },
      { id: 'std-lint', label: 'Ran project linter / formatter with zero errors (if configured)' },
      { id: 'std-secrets', label: 'Verified no API keys, .env files, or build junk are staged' },
    ],
  },
  {
    id: 'testing',
    title: 'Testing Requirements',
    icon: FlaskConical,
    accent: 'text-[#3fb950]',
    items: [
      { id: 'test-existing', label: 'Ran existing automated tests locally and confirmed they pass' },
      { id: 'test-added', label: 'Added or updated tests covering my change (when applicable)' },
      { id: 'test-manual', label: 'Manually verified the bug fix or new feature behavior' },
      { id: 'test-pr-notes', label: 'Prepared test output summary for the Pull Request description' },
    ],
  },
];

const TOTAL_CHECKLIST_ITEMS = CHECKLIST_GROUPS.reduce((sum, g) => sum + g.items.length, 0);

function CopyCommandCard({ id, title, command, copiedId, onCopy }) {
  return (
    <div className="rounded-md border border-[#30363d] bg-[#010409] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#21262d] bg-[#0d1117] px-3 py-1.5 text-[11px] text-[#8b949e]">
        <span className="inline-flex items-center gap-1.5">
          <Terminal className="h-3.5 w-3.5" />
          {title}
        </span>
        <button
          type="button"
          onClick={() => onCopy(id, command)}
          className="inline-flex items-center gap-1 text-[#58a6ff] hover:underline"
        >
          {copiedId === id ? (
            <>
              <Check className="h-3 w-3 text-[#3fb950]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto font-mono text-xs leading-relaxed text-[#e6edf3]">
        {command}
      </pre>
    </div>
  );
}

export default function IssueDetailsPage({
  issueRef,
  initialIssue = null,
  isSaved,
  onToggleSave,
  onBack,
  githubUsername,
  onUpdateUsername,
  onRateLimit,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [docSubTab, setDocSubTab] = useState('highlights');
  const [copiedId, setCopiedId] = useState(null);
  const [localUsername, setLocalUsername] = useState(githubUsername || '');

  const [issueData, setIssueData] = useState(initialIssue);
  const [comments, setComments] = useState([]);
  const [loadingIssue, setLoadingIssue] = useState(false);
  const [issueError, setIssueError] = useState(null);

  const [repoGuide, setRepoGuide] = useState(null);
  const [loadingRepo, setLoadingRepo] = useState(false);
  const [repoError, setRepoError] = useState(null);

  const [treeData, setTreeData] = useState(null);
  const [loadingTree, setLoadingTree] = useState(false);
  const [treeError, setTreeError] = useState(null);

  const [allProgress, setAllProgress] = useLocalStorage(
    'oss_starter_issue_progress_v1',
    {}
  );

  const owner = issueRef?.owner || initialIssue?.repository?.owner || '';
  const repo = issueRef?.repo || initialIssue?.repository?.name || '';
  const number = issueRef?.number || initialIssue?.number || null;
  const repoSlug = owner && repo ? `${owner}/${repo}` : '';
  const progressKey = repoSlug && number ? `${repoSlug}#${number}` : repoSlug;

  const currentProgress = allProgress[progressKey] || {
    steps: [],
    checklist: [],
  };

  useEffect(() => {
    setLocalUsername(githubUsername || '');
  }, [githubUsername]);

  const loadAll = useCallback(
    async (signal) => {
      if (!owner || !repo) return;

      if (number) {
        setLoadingIssue(true);
        setIssueError(null);
        fetchIssueDetails(owner, repo, number, { signal })
          .then((res) => {
            setIssueData(res.issue);
            setComments(res.comments || []);
            if (res.rateLimit) onRateLimit?.(res.rateLimit);
          })
          .catch((err) => {
            if (err.name !== 'AbortError') setIssueError(err);
          })
          .finally(() => setLoadingIssue(false));
      }

      setLoadingRepo(true);
      setRepoError(null);
      fetchRepositoryGuide(owner, repo, { signal })
        .then((guide) => {
          setRepoGuide(guide);
          if (guide.rateLimit) onRateLimit?.(guide.rateLimit);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setRepoError(err);
        })
        .finally(() => setLoadingRepo(false));

      setLoadingTree(true);
      setTreeError(null);
      fetchRepositoryTree(owner, repo, '', { signal })
        .then((tree) => {
          setTreeData(tree);
          if (tree.rateLimit) onRateLimit?.(tree.rateLimit);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setTreeError(err);
        })
        .finally(() => setLoadingTree(false));
    },
    [owner, repo, number]
  );

  useEffect(() => {
    const controller = new AbortController();
    setIssueData(initialIssue);
    setComments([]);
    setRepoGuide(null);
    setTreeData(null);
    loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  const toggleProgressItem = (bucket, id) => {
    if (!progressKey) return;
    setAllProgress((prev) => {
      const existing = prev[progressKey] || { steps: [], checklist: [] };
      const list = existing[bucket] || [];
      const nextList = list.includes(id)
        ? list.filter((item) => item !== id)
        : [...list, id];
      return {
        ...prev,
        [progressKey]: {
          ...existing,
          [bucket]: nextList,
        },
      };
    });
  };

  const resetProgress = () => {
    if (!progressKey) return;
    setAllProgress((prev) => {
      const next = { ...prev };
      delete next[progressKey];
      return next;
    });
  };

  const copyText = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const commands = useMemo(
    () =>
      buildDynamicGitCommands({
        owner,
        repo,
        defaultBranch: repoGuide?.defaultBranch || 'main',
        issueNumber: number,
        issueTitle: issueData?.title || '',
        username: localUsername,
      }),
    [owner, repo, repoGuide?.defaultBranch, number, issueData?.title, localUsername]
  );

  const guideSteps = useMemo(
    () => [
      {
        id: 'fork',
        title: 'Fork the Repository',
        description: `Create your own copy of ${repoSlug} on GitHub so you can push commits safely without direct write access.`,
        linkUrl: commands.forkUrl,
        linkLabel: `Fork ${repoSlug}`,
        command: null,
        commandTitle: null,
      },
      {
        id: 'clone',
        title: 'Clone Your Fork & Configure Upstream',
        description:
          'Download your forked repository to your machine and link the original repository as upstream to stay in sync.',
        command: commands.clone,
        commandTitle: 'Clone & remotes',
      },
      {
        id: 'branch',
        title: 'Sync Main & Create a Feature Branch',
        description: `Create a dedicated branch (${commands.branchName}) from ${repoGuide?.defaultBranch || 'main'} before making any edits.`,
        command: commands.branch,
        commandTitle: 'Create branch',
      },
      {
        id: 'changes',
        title: 'Make Changes & Inspect Your Diff',
        description:
          'Implement the minimal change needed to solve the issue. Run local checks/tests, then verify exactly what changed.',
        command: commands.changes,
        commandTitle: 'Review changes',
      },
      {
        id: 'commit',
        title: 'Stage & Commit Your Work',
        description:
          'Stage only the files related to this issue and write a clear commit message referencing the issue number.',
        command: commands.commit,
        commandTitle: 'Commit changes',
      },
      {
        id: 'push',
        title: 'Push Branch to Your Fork',
        description:
          'Upload your feature branch to your fork on GitHub, then open a Pull Request against the upstream repository.',
        command: commands.push,
        commandTitle: 'Push branch',
      },
      {
        id: 'pr',
        title: 'Open the Pull Request',
        description:
          'On GitHub, click “Compare & pull request” and use this starter description so maintainers can review your PR quickly.',
        command: commands.prDescription,
        commandTitle: 'PR description template',
      },
    ],
    [repoSlug, commands, repoGuide?.defaultBranch]
  );

  const stepsCompleted = currentProgress.steps.length;
  const checklistCompleted = currentProgress.checklist.length;
  const overallTotal = guideSteps.length + TOTAL_CHECKLIST_ITEMS;
  const overallDone = stepsCompleted + checklistCompleted;
  const overallPct = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;

  if (!owner || !repo) {
    return (
      <ErrorState
        title="No issue selected"
        error="Return to Explore Issues or Dashboard and click Details on any issue."
        onRetry={onBack}
      />
    );
  }

  const displayIssue = issueData || initialIssue;

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#161b22] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#21262d]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadAll()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#161b22] px-3 py-1.5 text-xs text-[#e6edf3] hover:bg-[#21262d]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingIssue || loadingRepo ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {displayIssue && (
            <button
              type="button"
              onClick={() => onToggleSave(displayIssue)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                isSaved
                  ? 'border-[#388bfd]/50 bg-[#1f6feb]/20 text-[#58a6ff]'
                  : 'border-[#30363d] bg-[#161b22] text-[#e6edf3] hover:bg-[#21262d]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save Issue'}
            </button>
          )}

          {displayIssue?.htmlUrl && (
            <a
              href={displayIssue.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2ea043]"
            >
              Open on GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Issue Header Card */}
      <section className="rounded-xl border border-[#30363d] bg-[#161b22] p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#8b949e]">
          <a
            href={`https://github.com/${repoSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[#58a6ff] hover:underline"
          >
            <GitBranch className="h-3.5 w-3.5" />
            {repoSlug}
          </a>
          {number && <span>#{number}</span>}
          {displayIssue?.state && (
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                displayIssue.state === 'open'
                  ? 'border-[#2ea043]/40 bg-[#238636]/20 text-[#3fb950]'
                  : 'border-[#a371f7]/40 bg-[#a371f7]/15 text-[#a371f7]'
              }`}
            >
              {displayIssue.state}
            </span>
          )}
          {repoGuide?.primaryLanguage && (
            <span className="inline-flex items-center gap-1.5 text-[#c9d1d9]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: LANGUAGE_COLORS[repoGuide.primaryLanguage] || '#8b949e' }}
              />
              {repoGuide.primaryLanguage}
            </span>
          )}
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-[#e6edf3] leading-snug">
          {displayIssue?.title || (loadingIssue ? 'Loading issue…' : `${repoSlug} #${number}`)}
        </h2>

        {displayIssue?.labels?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {displayIssue.labels.map((label) => (
              <span
                key={label.id || label.name}
                className="inline-flex items-center rounded-full border border-white/10 px-2.5 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: normalizeHex(label.color),
                  color: getReadableTextColor(label.color),
                }}
                title={label.description || label.name}
              >
                {label.name}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-[#8b949e]">
          {displayIssue?.author && (
            <a
              href={displayIssue.author.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#e6edf3]"
            >
              <img
                src={displayIssue.author.avatarUrl}
                alt={displayIssue.author.login}
                className="h-5 w-5 rounded-full border border-[#30363d]"
              />
              <span>@{displayIssue.author.login}</span>
            </a>
          )}
          {displayIssue?.createdAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Opened {formatRelativeTime(displayIssue.createdAt)}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            {displayIssue?.comments ?? 0} comments
          </span>
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="h-3.5 w-3.5" />
            {displayIssue?.reactions ?? 0} reactions
          </span>
          {displayIssue?.milestone && (
            <span className="rounded bg-[#21262d] px-2 py-0.5 text-[#c9d1d9]">
              Milestone: {displayIssue.milestone.title}
            </span>
          )}
          <span className="ml-auto font-mono text-[11px] text-[#3fb950]">
            Progress: {overallDone}/{overallTotal} ({overallPct}%)
          </span>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#21262d] overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview & Comments', icon: AlertCircle },
          { id: 'tree', label: 'Directory Tree', icon: FolderTree },
          { id: 'docs', label: 'README & CONTRIBUTING', icon: BookOpen },
          {
            id: 'guide',
            label: `Checklist & Step Guide (${overallPct}%)`,
            icon: GitPullRequest,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border-[#f78166] text-[#e6edf3]'
                  : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & COMMENTS */}
      {activeTab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {issueError && (
              <ErrorState
                title="Could not refresh full issue details"
                error={issueError}
                onRetry={() => loadAll()}
              />
            )}

            <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#8b949e]">
                Issue Description
              </div>
              {loadingIssue && !displayIssue?.body ? (
                <LoadingSpinner label="Loading issue description…" />
              ) : (
                <SafeMarkdownViewer
                  content={displayIssue?.body}
                  emptyMessage="No description text was provided for this issue. Open it on GitHub to view full context."
                />
              )}
            </section>

            {/* Real GitHub Comments */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#e6edf3]">
                Recent Comments ({comments.length})
              </h3>
              {loadingIssue && comments.length === 0 ? (
                <LoadingSpinner label="Loading issue discussion…" />
              ) : comments.length === 0 ? (
                <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 text-xs text-[#8b949e]">
                  No comments loaded yet for this issue.
                </div>
              ) : (
                <div className="space-y-3">
                  {comments.map((comment) => (
                    <article
                      key={comment.id}
                      className="rounded-lg border border-[#30363d] bg-[#161b22] overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[#21262d] bg-[#0d1117] px-4 py-2 text-xs text-[#8b949e]">
                        <div className="flex items-center gap-2">
                          {comment.user?.avatarUrl && (
                            <img
                              src={comment.user.avatarUrl}
                              alt={comment.user.login}
                              className="h-5 w-5 rounded-full border border-[#30363d]"
                            />
                          )}
                          <span className="font-medium text-[#e6edf3]">
                            @{comment.user?.login || 'unknown'}
                          </span>
                          {comment.authorAssociation && comment.authorAssociation !== 'NONE' && (
                            <span className="rounded-full border border-[#30363d] bg-[#161b22] px-2 py-0.5 text-[10px] capitalize">
                              {comment.authorAssociation.toLowerCase()}
                            </span>
                          )}
                          <span>commented {formatRelativeTime(comment.createdAt)}</span>
                        </div>
                        <a
                          href={comment.htmlUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#58a6ff] hover:underline"
                        >
                          GitHub ↗
                        </a>
                      </div>
                      <div className="p-4">
                        <SafeMarkdownViewer content={comment.body} />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Repository Summary Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#e6edf3]">Repository Info</h3>
              {loadingRepo && !repoGuide && (
                <LoadingSpinner label="Loading repository metadata…" />
              )}
              {repoError && (
                <p className="text-xs text-[#f85149]">{repoError.message}</p>
              )}
              {repoGuide && (
                <>
                  <p className="text-xs text-[#8b949e] leading-relaxed">
                    {repoGuide.description || 'No description provided on GitHub.'}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded border border-[#21262d] bg-[#0d1117] p-2.5">
                      <div className="text-[#8b949e] flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 text-[#d29922]" /> Stars
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#e6edf3]">
                        {formatNumber(repoGuide.stars)}
                      </div>
                    </div>
                    <div className="rounded border border-[#21262d] bg-[#0d1117] p-2.5">
                      <div className="text-[#8b949e] flex items-center gap-1">
                        <GitFork className="h-3.5 w-3.5 text-[#58a6ff]" /> Forks
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#e6edf3]">
                        {formatNumber(repoGuide.forks)}
                      </div>
                    </div>
                    <div className="rounded border border-[#21262d] bg-[#0d1117] p-2.5">
                      <div className="text-[#8b949e] flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5 text-[#3fb950]" /> Issues
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#e6edf3]">
                        {formatNumber(repoGuide.openIssues)}
                      </div>
                    </div>
                    <div className="rounded border border-[#21262d] bg-[#0d1117] p-2.5">
                      <div className="text-[#8b949e] flex items-center gap-1">
                        <Scale className="h-3.5 w-3.5 text-[#a371f7]" /> License
                      </div>
                      <div className="mt-1 font-mono font-semibold text-[#e6edf3] truncate">
                        {repoGuide.license || 'None'}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-[#8b949e]">
                    Default branch:{' '}
                    <code className="font-mono text-[#e6edf3]">{repoGuide.defaultBranch}</code>
                  </div>
                  {repoGuide.topics?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {repoGuide.topics.slice(0, 8).map((topic) => (
                        <span
                          key={topic}
                          className="rounded-full border border-[#388bfd]/30 bg-[#1f6feb]/15 px-2 py-0.5 text-[10px] text-[#58a6ff]"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#e6edf3]">Quick Actions</span>
                <span className="font-mono text-[#3fb950]">{overallPct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#21262d] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#238636] transition-all"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('tree')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
              >
                <FolderTree className="h-3.5 w-3.5 text-[#58a6ff]" />
                Browse Repository Tree
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#238636] px-3 py-2 text-xs font-medium text-white hover:bg-[#2ea043]"
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                Open Step-by-Step Guide
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: INTERACTIVE DIRECTORY TREE */}
      {activeTab === 'tree' && (
        <section className="space-y-4">
          {loadingTree && <LoadingSpinner label="Retrieving repository directory tree from GitHub…" />}
          {!loadingTree && treeError && (
            <ErrorState
              title="Could not load repository directory tree"
              error={treeError}
              onRetry={() => loadAll()}
            />
          )}
          {!loadingTree && !treeError && treeData && (
            <DirectoryTree
              owner={owner}
              repo={repo}
              branch={treeData.branch}
              entries={treeData.tree}
              truncated={treeData.truncated}
              totalEntries={treeData.totalEntries}
            />
          )}
        </section>
      )}

      {/* TAB 3: README & CONTRIBUTING DOCS */}
      {activeTab === 'docs' && (
        <section className="space-y-4">
          {loadingRepo && <LoadingSpinner label="Fetching README.md and CONTRIBUTING.md…" />}
          {!loadingRepo && repoError && (
            <ErrorState
              title="Could not load repository documentation"
              error={repoError}
              onRetry={() => loadAll()}
            />
          )}
          {!loadingRepo && repoGuide && (
            <div className="rounded-lg border border-[#30363d] bg-[#161b22] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#21262d] bg-[#0d1117] px-4">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {[
                    { id: 'highlights', label: 'Key Guidelines', icon: CheckCircle2 },
                    { id: 'readme', label: 'README.md', icon: FileText },
                    {
                      id: 'contributing',
                      label: repoGuide.contributingPath || 'CONTRIBUTING.md',
                      icon: BookOpen,
                    },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDocSubTab(t.id)}
                        className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-medium whitespace-nowrap ${
                          docSubTab === t.id
                            ? 'border-[#f78166] text-[#e6edf3]'
                            : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {docSubTab === 'readme' && repoGuide.readmeUrl && (
                  <a
                    href={repoGuide.readmeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#58a6ff] hover:underline"
                  >
                    View full README ↗
                  </a>
                )}
                {docSubTab === 'contributing' && repoGuide.contributingUrl && (
                  <a
                    href={repoGuide.contributingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#58a6ff] hover:underline"
                  >
                    View full CONTRIBUTING ↗
                  </a>
                )}
              </div>

              <div className="p-5 max-h-[600px] overflow-y-auto">
                {docSubTab === 'highlights' && (
                  <div className="space-y-4">
                    <p className="text-xs text-[#8b949e]">
                      Automatically extracted sections from this repository&rsquo;s actual{' '}
                      <code className="font-mono">CONTRIBUTING.md</code> and{' '}
                      <code className="font-mono">README.md</code>.
                    </p>
                    {Object.entries(repoGuide.contributionHighlights || {}).map(
                      ([key, group]) => (
                        <div
                          key={key}
                          className="rounded-lg border border-[#30363d] bg-[#0d1117] p-4 space-y-2.5"
                        >
                          <h4 className="text-sm font-semibold text-[#e6edf3]">{group.label}</h4>
                          {group.sections?.length > 0 ? (
                            <div className="space-y-3">
                              {group.sections.map((sec, idx) => (
                                <div key={`${sec.heading}-${idx}`} className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="font-semibold text-[#58a6ff]">
                                      {sec.heading}
                                    </span>
                                    <span className="rounded bg-[#21262d] px-1.5 py-0.5 font-mono text-[10px] text-[#8b949e]">
                                      {sec.source}
                                    </span>
                                  </div>
                                  <SafeMarkdownViewer content={sec.excerpt} />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#8b949e]">
                              No dedicated &ldquo;{group.label}&rdquo; section was found in README.md or CONTRIBUTING.md. Check the repository directly on GitHub before submitting a PR.
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}

                {docSubTab === 'readme' && (
                  <>
                    <SafeMarkdownViewer
                      content={repoGuide.readmeSnippet}
                      emptyMessage="No README.md was found for this repository."
                    />
                    {repoGuide.readmeTruncated && (
                      <p className="mt-4 text-xs text-[#d29922]">
                        Preview truncated at 12,000 characters. Use the &ldquo;View full README&rdquo; link above for the complete file.
                      </p>
                    )}
                  </>
                )}

                {docSubTab === 'contributing' && (
                  <>
                    <SafeMarkdownViewer
                      content={repoGuide.contributingSnippet}
                      emptyMessage="No CONTRIBUTING.md was found in the root, .github/, or docs/ folders. Follow the repository README and standard fork-branch-PR workflow."
                    />
                    {repoGuide.contributingTruncated && (
                      <p className="mt-4 text-xs text-[#d29922]">
                        Preview truncated at 12,000 characters. Use the link above to read the complete guide on GitHub.
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: CONTRIBUTION CHECKLIST & DYNAMIC STEP-BY-STEP GUIDE */}
      {activeTab === 'guide' && (
        <div className="space-y-6">
          {/* Progress Header + GitHub Username Config */}
          <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#e6edf3]">
                  Personalized Contribution Workspace for <code className="font-mono text-[#58a6ff]">{repoSlug}</code>
                </h3>
                <p className="mt-1 text-xs text-[#8b949e]">
                  Check off tasks and copy dynamic Git commands tailored to this repository and your GitHub username. Saved per issue in localStorage.
                </p>
              </div>
              {overallDone > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs text-[#8b949e] hover:text-[#e6edf3]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset this issue
                </button>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2 items-end">
              <label className="space-y-1.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#c9d1d9] font-medium">
                  <User className="h-3.5 w-3.5 text-[#58a6ff]" />
                  Your GitHub Username (updates all Git commands live)
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={localUsername}
                    onChange={(e) => setLocalUsername(e.target.value)}
                    placeholder="e.g. your-github-username"
                    className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-sm font-mono text-[#e6edf3] placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateUsername?.(localUsername.trim().replace(/^@/, ''))}
                    className="rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
                  >
                    Save
                  </button>
                </div>
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#8b949e]">Overall Completion</span>
                  <span className="font-mono font-semibold text-[#3fb950]">
                    {overallDone}/{overallTotal} ({overallPct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#21262d] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#238636] transition-all duration-300"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Contribution Checklist (Setup, Coding Standards, Testing) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#e6edf3]">
                Contribution Checklist
              </h3>
              <span className="text-xs font-mono text-[#8b949e]">
                {checklistCompleted}/{TOTAL_CHECKLIST_ITEMS} checked
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              {CHECKLIST_GROUPS.map((group) => {
                const Icon = group.icon;
                const groupDone = group.items.filter((item) =>
                  currentProgress.checklist.includes(item.id)
                ).length;
                return (
                  <div
                    key={group.id}
                    className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
                        <Icon className={`h-4 w-4 ${group.accent}`} />
                        {group.title}
                      </h4>
                      <span className="font-mono text-[11px] text-[#8b949e]">
                        {groupDone}/{group.items.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {group.items.map((item) => {
                        const checked = currentProgress.checklist.includes(item.id);
                        return (
                          <label
                            key={item.id}
                            className="flex items-start gap-2.5 rounded-md border border-[#21262d] bg-[#0d1117] px-3 py-2 text-xs cursor-pointer hover:border-[#30363d]"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProgressItem('checklist', item.id)}
                              className="mt-0.5 h-3.5 w-3.5 rounded accent-[#238636]"
                            />
                            <span
                              className={
                                checked ? 'text-[#8b949e] line-through' : 'text-[#c9d1d9]'
                              }
                            >
                              {item.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Step-by-Step Contribution Guide */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#e6edf3]">
                Step-by-Step Git Workflow
              </h3>
              <span className="text-xs font-mono text-[#8b949e]">
                {stepsCompleted}/{guideSteps.length} completed
              </span>
            </div>

            <div className="space-y-3">
              {guideSteps.map((step, index) => {
                const done = currentProgress.steps.includes(step.id);
                return (
                  <article
                    key={step.id}
                    className={`rounded-lg border p-4 sm:p-5 transition-colors ${
                      done
                        ? 'border-[#2ea043]/40 bg-[#238636]/5'
                        : 'border-[#30363d] bg-[#161b22]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleProgressItem('steps', step.id)}
                        aria-label={
                          done
                            ? `Mark step ${index + 1} incomplete`
                            : `Mark step ${index + 1} complete`
                        }
                        className="mt-0.5 shrink-0"
                      >
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 text-[#3fb950]" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#6e7681] hover:text-[#e6edf3]" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div>
                          <div className="text-[11px] font-mono uppercase tracking-wider text-[#8b949e]">
                            Step {index + 1}
                          </div>
                          <h4
                            className={`text-sm sm:text-base font-semibold ${
                              done ? 'text-[#3fb950]' : 'text-[#e6edf3]'
                            }`}
                          >
                            {step.title}
                          </h4>
                        </div>
                        <p className="text-xs sm:text-sm text-[#c9d1d9] leading-relaxed">
                          {step.description}
                        </p>

                        {step.linkUrl && (
                          <a
                            href={step.linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2ea043]"
                          >
                            {step.linkLabel}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}

                        {step.command && (
                          <CopyCommandCard
                            id={`step-${step.id}`}
                            title={step.commandTitle}
                            command={step.command}
                            copiedId={copiedId}
                            onCopy={copyText}
                          />
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
