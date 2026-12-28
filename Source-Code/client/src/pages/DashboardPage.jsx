import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  Compass,
  Bookmark,
  Tag,
  HelpCircle,
  ArrowRight,
  RefreshCw,
  Code2,
  GitPullRequest,
  CheckCircle2,
  FolderGit2,
  GraduationCap,
  BookOpen,
  User,
  Activity,
  BarChart3,
  ExternalLink,
  Clock,
} from 'lucide-react';
import {
  fetchIssueStats,
  fetchIssues,
  fetchUserContributions,
} from '../api/client.js';
import { formatNumber, formatRelativeTime } from '../utils/format.js';
import { CONTRIBUTION_STEPS, PR_CHECKLIST } from '../data/guides.js';
import LanguageSelector from '../components/LanguageSelector.jsx';
import IssueCard from '../components/IssueCard.jsx';
import { IssueSkeletonGrid } from '../components/LoadingState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function DashboardPage({
  preferences,
  onUpdatePreferences,
  savedIssues,
  savedIds,
  onToggleSave,
  onInspectIssue,
  onOpenRepoGuide,
  onNavigate,
  onRateLimit,
}) {
  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [ghContribs, setGhContribs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const selectedLanguages = preferences.preferredLanguages || [];

  // Read local progress & student profile safely
  const localMeta = useMemo(() => {
    const readJson = (key, fallback) => {
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    };
    return {
      studentProfile: readJson('oss_starter_student_profile', {}),
      guideSteps: readJson('oss_starter_guide_steps', []),
      prChecks: readJson('oss_starter_pr_checks', []),
      issueProgress: readJson('oss_starter_issue_progress_v1', {}),
    };
  }, [savedIssues, reloadTick]);

  const activeUsername = (
    localMeta.studentProfile?.githubUsername ||
    preferences.githubUsername ||
    ''
  ).trim();

  const loadDashboard = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const statsLangs = selectedLanguages.length === 1 ? selectedLanguages : [];
        const requests = [
          fetchIssueStats(statsLangs, { signal }),
          fetchIssues(
            {
              languages: selectedLanguages,
              labels:
                preferences.defaultLabels?.length > 0
                  ? preferences.defaultLabels
                  : ['good first issue', 'help wanted'],
              sort: 'recently_updated',
              unassignedOnly: preferences.unassignedOnly,
              page: 1,
              perPage: 6,
            },
            { signal }
          ),
        ];
        if (activeUsername) {
          requests.push(fetchUserContributions(activeUsername, { signal }));
        }

        const results = await Promise.allSettled(requests);
        if (results[0].status === 'fulfilled') setStats(results[0].value);
        if (results[1].status === 'fulfilled') {
          setIssues(results[1].value.items || []);
          if (results[1].value.rateLimit) onRateLimit?.(results[1].value.rateLimit);
        } else if (results[1].reason?.name !== 'AbortError') {
          setError(results[1].reason);
        }
        if (results[2]?.status === 'fulfilled') {
          setGhContribs(results[2].value);
        } else if (!activeUsername) {
          setGhContribs(null);
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [
      selectedLanguages.join(','),
      (preferences.defaultLabels || []).join(','),
      preferences.unassignedOnly,
      activeUsername,
    ]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard, reloadTick]);

  // Derived real metrics (zero dummy data)
  const metrics = useMemo(() => {
    const savedList = savedIssues || [];
    const savedProjectsSet = new Set(
      savedList.map((i) => i.repository?.fullName).filter(Boolean)
    );
    const localPrCount = savedList.filter((i) => i.trackingStatus === 'pr_opened').length;

    const completedIssueKeys = new Set();
    for (const issue of savedList) {
      if (issue.trackingStatus === 'pr_opened') {
        completedIssueKeys.add(`${issue.repository?.fullName}#${issue.number}`);
      }
    }
    for (const [key, prog] of Object.entries(localMeta.issueProgress || {})) {
      if (Array.isArray(prog?.steps) && prog.steps.length >= 6) {
        completedIssueKeys.add(key);
      }
    }

    const totalGuideItems = CONTRIBUTION_STEPS.length + PR_CHECKLIST.length;
    const doneGuideItems =
      (Array.isArray(localMeta.guideSteps) ? localMeta.guideSteps.length : 0) +
      (Array.isArray(localMeta.prChecks) ? localMeta.prChecks.length : 0);
    const learningPct =
      totalGuideItems > 0 ? Math.min(100, Math.round((doneGuideItems / totalGuideItems) * 100)) : 0;

    const pullRequests = ghContribs ? ghContribs.totalPullRequests || 0 : localPrCount;
    const totalContributions = ghContribs
      ? (ghContribs.totalPullRequests || 0) + (ghContribs.totalIssuesOpened || 0)
      : localPrCount + completedIssueKeys.size;

    const statusCounts = {
      bookmarked: savedList.filter((i) => (i.trackingStatus || 'bookmarked') === 'bookmarked').length,
      reading: savedList.filter((i) => i.trackingStatus === 'reading').length,
      in_progress: savedList.filter((i) => i.trackingStatus === 'in_progress').length,
      pr_opened: localPrCount,
    };

    return {
      totalContributions,
      completedIssues: completedIssueKeys.size,
      pullRequests,
      savedProjects: savedProjectsSet.size,
      learningPct,
      doneGuideItems,
      totalGuideItems,
      statusCounts,
    };
  }, [savedIssues, localMeta, ghContribs]);

  // Recent activity items derived from real GitHub & localStorage events
  const recentActivities = useMemo(() => {
    const feed = [];

    for (const item of (savedIssues || []).slice(0, 4)) {
      feed.push({
        id: `saved-${item.id}`,
        title: `Saved issue #${item.number}: ${item.title}`,
        meta: item.repository?.fullName || 'Saved locally',
        time: item.savedAt || item.updatedAt,
        badge: (item.trackingStatus || 'bookmarked').replace('_', ' '),
        tone:
          item.trackingStatus === 'pr_opened'
            ? 'green'
            : item.trackingStatus === 'in_progress'
            ? 'cyan'
            : 'blue',
        onClick: () => onInspectIssue?.(item),
      });
    }

    for (const pr of (ghContribs?.pullRequests || []).slice(0, 3)) {
      feed.push({
        id: `pr-${pr.id}`,
        title: pr.title,
        meta: `${pr.repository?.fullName || 'GitHub'} · PR #${pr.number}`,
        time: pr.updatedAt,
        badge: pr.merged ? 'merged' : pr.state,
        tone: pr.merged ? 'green' : 'cyan',
        href: pr.htmlUrl,
      });
    }

    return feed
      .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
      .slice(0, 6);
  }, [savedIssues, ghContribs, onInspectIssue]);

  const greetingName =
    localMeta.studentProfile?.name ||
    (activeUsername ? `@${activeUsername}` : '');

  const chartBars = [
    { label: 'Bookmarked', count: metrics.statusCounts.bookmarked, color: 'bg-cyan-400' },
    { label: 'Investigating', count: metrics.statusCounts.reading, color: 'bg-sky-400' },
    { label: 'In Progress', count: metrics.statusCounts.in_progress, color: 'bg-[#58a6ff]' },
    { label: 'PR Opened', count: metrics.statusCounts.pr_opened, color: 'bg-[#3fb950]' },
  ];
  const maxBar = Math.max(1, ...chartBars.map((b) => b.count));

  const gfiCount = stats?.goodFirstIssueCount || 0;
  const hwCount = stats?.helpWantedCount || 0;
  const totalLabelIssues = Math.max(1, gfiCount + hwCount);
  const gfiPct = Math.round((gfiCount / totalLabelIssues) * 100);
  const hwPct = 100 - gfiPct;

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Quick Actions */}
      <section className="rounded-xl border border-[#30363d] bg-gradient-to-br from-[#0f172a] via-[#161b22] to-[#0d1117] p-5 sm:p-6 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3fb950]" />
              Live GitHub Workspace
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#e6edf3]">
              {greetingName ? `Welcome back, ${greetingName}` : 'Welcome to FirstPR'}
            </h2>
            <p className="text-sm text-[#8b949e] max-w-2xl">
              Track your open-source contributions, monitor learning progress, and jump straight into beginner-friendly GitHub issues.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d] transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2ea043] transition-colors"
            >
              Explore Issues
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="mt-4 pt-4 border-t border-[#21262d] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('project-guide')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-400/60 hover:bg-[#161b22] transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Project Guide
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contribution-guide')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-medium text-[#3fb950] hover:border-[#3fb950]/60 hover:bg-[#161b22] transition-colors"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Contribution Guide
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-contributions')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:border-[#58a6ff] hover:bg-[#161b22] transition-colors"
          >
            <Bookmark className="h-3.5 w-3.5 text-cyan-400" />
            My Contributions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:border-[#58a6ff] hover:bg-[#161b22] transition-colors"
          >
            <User className="h-3.5 w-3.5 text-[#58a6ff]" />
            Edit Profile
          </button>
        </div>
      </section>

      {/* Primary KPI Cards */}
      <section className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-cyan-400/50 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Total Contributions</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {metrics.totalContributions}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            {ghContribs ? 'Live GitHub PRs & issues' : 'Tracked locally'}
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-[#3fb950]/50 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Completed Issues</span>
            <CheckCircle2 className="h-4 w-4 text-[#3fb950]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {metrics.completedIssues}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            PR opened or guide done
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-cyan-400/50 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Pull Requests</span>
            <GitPullRequest className="h-4 w-4 text-cyan-300" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {metrics.pullRequests}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            {ghContribs ? `@${activeUsername} on GitHub` : 'Marked PR Opened'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('my-contributions')}
          className="text-left rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-[#58a6ff] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Saved Projects</span>
            <FolderGit2 className="h-4 w-4 text-[#58a6ff]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {metrics.savedProjects}
          </div>
          <div className="mt-1 text-[11px] text-cyan-400">
            {savedIssues.length} saved issues →
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contribution-guide')}
          className="text-left rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-[#3fb950] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Learning Progress</span>
            <GraduationCap className="h-4 w-4 text-[#3fb950]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#3fb950]">
            {metrics.learningPct}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#21262d] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-[#3fb950] transition-all duration-300"
              style={{ width: `${metrics.learningPct}%` }}
            />
          </div>
        </button>
      </section>

      {/* Charts & Recent Activity */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Contribution Statistics Charts */}
        <div className="lg:col-span-7 rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
                <BarChart3 className="h-4 w-4 text-cyan-400" />
                Contribution Statistics
              </h3>
              <p className="text-xs text-[#8b949e]">
                Your saved issue workflow breakdown &amp; live GitHub label ratio.
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#8b949e]">
              {metrics.doneGuideItems}/{metrics.totalGuideItems} guide steps
            </span>
          </div>

          {/* Workflow Status Bar Chart */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {chartBars.map((bar) => {
              const heightPct = bar.count === 0 ? 6 : Math.max(18, Math.round((bar.count / maxBar) * 100));
              return (
                <div
                  key={bar.label}
                  className="rounded-md border border-[#21262d] bg-[#0d1117] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-end h-20 w-full rounded bg-[#161b22] p-1.5 overflow-hidden">
                    <div
                      className={`w-full rounded-sm ${bar.color} transition-all duration-500`}
                      style={{ height: `${heightPct}%` }}
                      title={`${bar.label}: ${bar.count}`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8b949e] truncate">{bar.label}</span>
                    <span className="font-mono font-semibold text-[#e6edf3]">{bar.count}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live GitHub Issue Distribution */}
          <div className="space-y-2 pt-2 border-t border-[#21262d]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#c9d1d9]">
                <Tag className="h-3.5 w-3.5 text-cyan-400" />
                good first issue: <strong className="font-mono text-[#e6edf3]">{stats ? formatNumber(gfiCount) : loading ? '…' : '—'}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#c9d1d9]">
                <HelpCircle className="h-3.5 w-3.5 text-[#3fb950]" />
                help wanted: <strong className="font-mono text-[#e6edf3]">{stats ? formatNumber(hwCount) : loading ? '…' : '—'}</strong>
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#21262d]">
              <div
                className="h-full bg-cyan-400 transition-all duration-500"
                style={{ width: `${stats ? gfiPct : 50}%` }}
              />
              <div
                className="h-full bg-[#3fb950] transition-all duration-500"
                style={{ width: `${stats ? hwPct : 50}%` }}
              />
            </div>
          </div>
        </div>

        {/* Recent Activities Feed */}
        <div className="lg:col-span-5 rounded-lg border border-[#30363d] bg-[#161b22] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
              <Clock className="h-4 w-4 text-[#3fb950]" />
              Recent Activities
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('my-contributions')}
              className="text-[11px] text-cyan-400 hover:underline"
            >
              View all
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-md border border-dashed border-[#30363d] bg-[#0d1117] px-4 py-8 text-center">
              <Activity className="h-6 w-6 text-[#6e7681] mb-2" />
              <p className="text-xs text-[#8b949e]">
                No recent activity yet. Bookmark an issue or connect your GitHub username in Profile to see live PRs here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#21262d] rounded-md border border-[#21262d] bg-[#0d1117] overflow-hidden">
              {recentActivities.map((act) => {
                const badgeClass =
                  act.tone === 'green'
                    ? 'border-[#2ea043]/40 bg-[#238636]/20 text-[#3fb950]'
                    : act.tone === 'cyan'
                    ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300'
                    : 'border-[#388bfd]/40 bg-[#1f6feb]/15 text-[#58a6ff]';

                return (
                  <div key={act.id} className="p-3 flex items-start justify-between gap-2.5 hover:bg-[#161b22]/70 transition-colors">
                    <div className="min-w-0">
                      {act.href ? (
                        <a
                          href={act.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-[#e6edf3] hover:text-cyan-300 hover:underline inline-flex items-center gap-1 line-clamp-1"
                        >
                          <span className="truncate">{act.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={act.onClick}
                          className="text-left text-xs font-medium text-[#e6edf3] hover:text-cyan-300 hover:underline line-clamp-1"
                        >
                          {act.title}
                        </button>
                      )}
                      <div className="mt-0.5 text-[11px] text-[#8b949e] font-mono truncate">
                        {act.meta}
                        {act.time ? ` · ${formatRelativeTime(act.time)}` : ''}
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${badgeClass}`}>
                      {act.badge}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Preferred Languages Picker */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
              <Code2 className="h-4 w-4 text-cyan-400" />
              Your Preferred Programming Languages
            </h3>
            <p className="text-xs text-[#8b949e]">
              Saved automatically in your browser. Select languages to personalize your issue feed (top 3 combined in search).
            </p>
          </div>
          {selectedLanguages.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdatePreferences({ preferredLanguages: [] })}
              className="text-xs text-[#8b949e] hover:text-[#e6edf3]"
            >
              Clear selection
            </button>
          )}
        </div>
        <LanguageSelector
          compact
          selected={selectedLanguages}
          onChange={(langs) => onUpdatePreferences({ preferredLanguages: langs })}
        />
      </section>

      {/* Recommended Live Issues */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[#e6edf3]">
              Recently Updated Issues For You
            </h3>
            <p className="text-xs text-[#8b949e]">
              Live results matching your preferences from the GitHub Search API.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:underline"
          >
            Open full explorer
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loading && <IssueSkeletonGrid count={4} />}

        {!loading && error && (
          <ErrorState
            title="Could not load dashboard issues"
            error={error}
            onRetry={() => setReloadTick((t) => t + 1)}
          />
        )}

        {!loading && !error && issues.length === 0 && (
          <EmptyState
            icon={Compass}
            title="No matching issues found"
            description="Try selecting fewer languages or exploring all open good first issues."
            action={
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="rounded-md bg-[#238636] px-4 py-2 text-xs font-medium text-white hover:bg-[#2ea043]"
              >
                Explore All Issues
              </button>
            }
          />
        )}

        {!loading && !error && issues.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {issues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                isSaved={savedIds.has(issue.id)}
                onToggleSave={onToggleSave}
                onInspect={onInspectIssue}
                onOpenRepoGuide={onOpenRepoGuide}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
