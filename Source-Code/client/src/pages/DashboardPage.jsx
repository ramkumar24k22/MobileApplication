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
  Sparkles,
  CircleDot,
  TrendingUp,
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

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getLastSixMonths() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-US', { month: 'short' }),
      prs: 0,
      issues: 0,
      saved: 0,
      total: 0,
    });
  }
  return months;
}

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
  const [chartTab, setChartTab] = useState('activity');
  const [hoveredMonth, setHoveredMonth] = useState(null);

  const selectedLanguages = preferences.preferredLanguages || [];

  // Safely read localStorage state for student profile & learning progress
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

  // Compute all real metrics from GitHub API & localStorage (zero dummy data)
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
    let finishedIssueChecklists = 0;
    for (const [key, prog] of Object.entries(localMeta.issueProgress || {})) {
      if (Array.isArray(prog?.steps) && prog.steps.length >= 6) {
        completedIssueKeys.add(key);
        finishedIssueChecklists += 1;
      }
    }

    const doneSteps = Array.isArray(localMeta.guideSteps) ? localMeta.guideSteps.length : 0;
    const doneChecks = Array.isArray(localMeta.prChecks) ? localMeta.prChecks.length : 0;
    const totalSteps = CONTRIBUTION_STEPS.length;
    const totalChecks = PR_CHECKLIST.length;
    const totalGuideItems = totalSteps + totalChecks;
    const doneGuideItems = doneSteps + doneChecks;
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

    // Build real 6-month contribution timeline from actual dates
    const months = getLastSixMonths();
    const monthIndex = new Map(months.map((m, idx) => [m.key, idx]));

    const bucketDate = (isoString, field) => {
      if (!isoString) return;
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const idx = monthIndex.get(key);
      if (idx !== undefined) {
        months[idx][field] += 1;
        months[idx].total += 1;
      }
    };

    for (const item of savedList) {
      bucketDate(item.savedAt || item.updatedAt, 'saved');
    }
    for (const pr of ghContribs?.pullRequests || []) {
      bucketDate(pr.createdAt || pr.updatedAt, 'prs');
    }
    for (const issue of ghContribs?.issues || []) {
      bucketDate(issue.createdAt || issue.updatedAt, 'issues');
    }

    return {
      totalContributions,
      completedIssues: completedIssueKeys.size,
      pullRequests,
      savedProjects: savedProjectsSet.size,
      learningPct,
      doneSteps,
      totalSteps,
      doneChecks,
      totalChecks,
      doneGuideItems,
      totalGuideItems,
      finishedIssueChecklists,
      statusCounts,
      timeline: months,
      timelineTotal: months.reduce((sum, m) => sum + m.total, 0),
    };
  }, [savedIssues, localMeta, ghContribs]);

  // Real recent activities timeline
  const recentActivities = useMemo(() => {
    const feed = [];

    for (const item of (savedIssues || []).slice(0, 5)) {
      const status = item.trackingStatus || 'bookmarked';
      feed.push({
        id: `saved-${item.id}`,
        kind: status === 'pr_opened' ? 'pr' : 'bookmark',
        title: `${status === 'pr_opened' ? 'Opened PR for' : 'Saved'} #${item.number}: ${item.title}`,
        meta: item.repository?.fullName || 'Saved locally',
        time: item.savedAt || item.updatedAt,
        badge: status.replace('_', ' '),
        tone:
          status === 'pr_opened'
            ? 'green'
            : status === 'in_progress'
            ? 'cyan'
            : 'blue',
        onClick: () => onInspectIssue?.(item),
      });
    }

    for (const pr of (ghContribs?.pullRequests || []).slice(0, 4)) {
      feed.push({
        id: `gh-pr-${pr.id}`,
        kind: 'pr',
        title: pr.title,
        meta: `${pr.repository?.fullName || 'GitHub'} · PR #${pr.number}`,
        time: pr.updatedAt,
        badge: pr.merged ? 'merged' : pr.state,
        tone: pr.merged ? 'green' : 'cyan',
        href: pr.htmlUrl,
      });
    }

    for (const ghIssue of (ghContribs?.issues || []).slice(0, 3)) {
      feed.push({
        id: `gh-issue-${ghIssue.id}`,
        kind: 'issue',
        title: ghIssue.title,
        meta: `${ghIssue.repository?.fullName || 'GitHub'} · Issue #${ghIssue.number}`,
        time: ghIssue.updatedAt,
        badge: ghIssue.state,
        tone: ghIssue.state === 'open' ? 'cyan' : 'green',
        href: ghIssue.htmlUrl,
      });
    }

    return feed
      .sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0))
      .slice(0, 6);
  }, [savedIssues, ghContribs, onInspectIssue]);

  const displayName =
    localMeta.studentProfile?.name ||
    (activeUsername ? `@${activeUsername}` : '');
  const displayAvatar = localMeta.studentProfile?.avatarUrl || '';
  const initials = (displayName || 'FP')
    .replace(/^@/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  // Workflow breakdown bars
  const workflowBars = [
    { label: 'Bookmarked', count: metrics.statusCounts.bookmarked, color: 'from-cyan-500 to-cyan-300', dot: 'bg-cyan-400' },
    { label: 'Investigating', count: metrics.statusCounts.reading, color: 'from-sky-500 to-sky-300', dot: 'bg-sky-400' },
    { label: 'In Progress', count: metrics.statusCounts.in_progress, color: 'from-blue-500 to-[#58a6ff]', dot: 'bg-[#58a6ff]' },
    { label: 'PR Opened', count: metrics.statusCounts.pr_opened, color: 'from-[#238636] to-[#3fb950]', dot: 'bg-[#3fb950]' },
  ];
  const maxWorkflow = Math.max(1, ...workflowBars.map((b) => b.count));

  // Live GitHub label stats for donut chart
  const gfiCount = stats?.goodFirstIssueCount || 0;
  const hwCount = stats?.helpWantedCount || 0;
  const totalLabelIssues = gfiCount + hwCount;
  const gfiRatio = totalLabelIssues > 0 ? gfiCount / totalLabelIssues : 0.5;
  const gfiPct = Math.round(gfiRatio * 100);
  const hwPct = 100 - gfiPct;

  // SVG Ring geometry (Learning Progress)
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (metrics.learningPct / 100) * ringCircumference;

  // SVG Donut geometry (GitHub Labels)
  const donutRadius = 46;
  const donutCirc = 2 * Math.PI * donutRadius;
  const gfiDash = gfiRatio * donutCirc;
  const hwDash = donutCirc - gfiDash;

  // SVG Timeline chart geometry
  const maxMonthVal = Math.max(1, ...metrics.timeline.map((m) => m.total));

  const quickActions = [
    {
      id: 'explore',
      label: 'Explore Issues',
      desc: 'Browse live tasks',
      icon: Compass,
      accent: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/25 group-hover:border-cyan-400/60',
    },
    {
      id: 'project-guide',
      label: 'Project Guide',
      desc: 'Inspect repo trees',
      icon: BookOpen,
      accent: 'text-sky-300 bg-sky-400/10 border-sky-400/25 group-hover:border-sky-400/60',
    },
    {
      id: 'contribution-guide',
      label: 'Contribution Guide',
      desc: 'Step-by-step Git',
      icon: GraduationCap,
      accent: 'text-[#3fb950] bg-[#238636]/15 border-[#2ea043]/30 group-hover:border-[#3fb950]/70',
    },
    {
      id: 'my-contributions',
      label: 'Saved Issues',
      desc: `${savedIssues.length} ${savedIssues.length === 1 ? 'issue' : 'issues'} tracked`,
      icon: Bookmark,
      accent: 'text-cyan-300 bg-cyan-400/10 border-cyan-400/25 group-hover:border-cyan-400/60',
    },
    {
      id: 'profile',
      label: 'Profile',
      desc: activeUsername ? `@${activeUsername}` : 'Link GitHub',
      icon: User,
      accent: 'text-[#3fb950] bg-[#238636]/15 border-[#2ea043]/30 group-hover:border-[#3fb950]/70',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Quick Actions */}
      <section className="relative overflow-hidden rounded-2xl border border-[#30363d] bg-gradient-to-br from-[#0c1a2e] via-[#111827] to-[#0d1117] p-5 sm:p-6 shadow-xl">
        {/* Ambient cyan & green glow */}
        <div
          className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #22d3ee 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #3fb950 0%, transparent 70%)' }}
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={displayName || 'Contributor'}
                className="h-14 w-14 shrink-0 rounded-full object-cover border-2 border-cyan-400/50 shadow-lg"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/20 to-[#238636]/20 text-lg font-bold text-cyan-300 shadow-lg">
                {initials}
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2ea043]/40 bg-[#238636]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#3fb950]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3fb950] animate-pulse" />
                  Live GitHub API
                </span>
                {selectedLanguages.length > 0 && (
                  <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 truncate max-w-[200px]">
                    {selectedLanguages.slice(0, 2).join(', ')}
                    {selectedLanguages.length > 2 ? ` +${selectedLanguages.length - 2}` : ''}
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#e6edf3]">
                {displayName
                  ? `${getTimeGreeting()}, ${displayName}`
                  : 'Welcome to FirstPR'}
              </h2>
              <p className="text-sm text-[#8b949e] max-w-2xl">
                Your open-source command center — track contributions, visualize progress, and land your next pull request.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#30363d] bg-[#161b22]/90 px-3.5 py-2 text-xs font-medium text-[#e6edf3] hover:border-cyan-400/50 hover:bg-[#1c2128] transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#238636] to-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:from-[#2ea043] hover:to-emerald-500 shadow-lg shadow-[#238636]/25 transition-all"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Explore Issues
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Action Tiles */}
        <div className="relative mt-5 pt-5 border-t border-[#21262d]/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => onNavigate(action.id)}
                className="group flex items-center gap-2.5 rounded-lg border border-[#21262d] bg-[#0d1117]/80 px-3 py-2.5 text-left hover:border-cyan-400/40 hover:bg-[#161b22] transition-all"
              >
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${action.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#e6edf3] truncate group-hover:text-cyan-300 transition-colors">
                    {action.label}
                  </div>
                  <div className="text-[10px] text-[#8b949e] truncate">
                    {action.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5 KPI Stat Cards */}
      <section className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        <div className="group relative overflow-hidden rounded-xl border border-[#30363d] bg-[#161b22] p-4 hover:border-cyan-400/50 transition-all">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cyan-400 to-sky-500 opacity-80" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">Total Contributions</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-400/10 text-cyan-400">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono text-[#e6edf3]">
            {metrics.totalContributions}
          </div>
          <div className="mt-1 text-[11px] text-[#8b949e] truncate">
            {ghContribs ? 'Live GitHub PRs & issues' : 'Tracked locally'}
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-[#30363d] bg-[#161b22] p-4 hover:border-[#3fb950]/50 transition-all">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#238636] to-[#3fb950] opacity-80" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">Completed Issues</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2ea043]/30 bg-[#238636]/15 text-[#3fb950]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono text-[#e6edf3]">
            {metrics.completedIssues}
          </div>
          <div className="mt-1 text-[11px] text-[#8b949e] truncate">
            PR opened or guide done
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-xl border border-[#30363d] bg-[#161b22] p-4 hover:border-cyan-400/50 transition-all">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-sky-400 to-cyan-300 opacity-80" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">Pull Requests</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-cyan-300">
              <GitPullRequest className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono text-[#e6edf3]">
            {metrics.pullRequests}
          </div>
          <div className="mt-1 text-[11px] text-[#8b949e] truncate">
            {ghContribs ? `@${activeUsername} on GitHub` : 'Marked PR Opened'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('my-contributions')}
          className="group relative overflow-hidden text-left rounded-xl border border-[#30363d] bg-[#161b22] p-4 hover:border-cyan-400/60 transition-all"
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#1f6feb] to-cyan-400 opacity-80" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">Saved Projects</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#388bfd]/30 bg-[#1f6feb]/15 text-[#58a6ff]">
              <FolderGit2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono text-[#e6edf3]">
            {metrics.savedProjects}
          </div>
          <div className="mt-1 text-[11px] text-cyan-400 truncate group-hover:underline">
            {savedIssues.length} saved issues →
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contribution-guide')}
          className="group relative overflow-hidden text-left rounded-xl border border-[#30363d] bg-[#161b22] p-4 hover:border-[#3fb950]/60 transition-all"
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cyan-400 to-[#3fb950] opacity-80" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#8b949e]">Learning Progress</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2ea043]/30 bg-[#238636]/15 text-[#3fb950]">
              <GraduationCap className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl sm:text-3xl font-bold font-mono text-[#3fb950]">
            {metrics.learningPct}%
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#21262d] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-[#3fb950] transition-all duration-500"
              style={{ width: `${metrics.learningPct}%` }}
            />
          </div>
        </button>
      </section>

      {/* Main Analytics Grid: Interactive Charts + Learning Ring */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Contribution Statistics Card with Tab Switcher */}
        <div className="lg:col-span-7 rounded-xl border border-[#30363d] bg-[#161b22] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
                <BarChart3 className="h-4 w-4 text-cyan-400" />
                Contribution Statistics
              </h3>
              <p className="mt-0.5 text-xs text-[#8b949e]">
                Real-time analytics from your GitHub profile, saved issues &amp; open label counts.
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-[#30363d] bg-[#0d1117] p-0.5 text-[11px]">
              {[
                { id: 'activity', label: '6M Activity' },
                { id: 'workflow', label: 'Workflow' },
                { id: 'labels', label: 'Labels' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartTab(tab.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    chartTab === tab.id
                      ? 'bg-gradient-to-r from-cyan-500/25 to-[#238636]/25 text-cyan-200 border border-cyan-400/30'
                      : 'text-[#8b949e] hover:text-[#e6edf3] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: Real 6-Month SVG Bar Chart */}
          {chartTab === 'activity' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-[#21262d] bg-[#0d1117] p-4">
                <div className="flex items-center justify-between text-[11px] text-[#8b949e] mb-3">
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-[#3fb950]" />
                    Last 6 months ({metrics.timelineTotal} tracked events)
                  </span>
                  {hoveredMonth && (
                    <span className="font-mono text-cyan-300">
                      {hoveredMonth.label}: {hoveredMonth.total} ({hoveredMonth.prs} PR · {hoveredMonth.issues} Iss · {hoveredMonth.saved} Saved)
                    </span>
                  )}
                </div>

                <svg
                  viewBox="0 0 420 150"
                  className="w-full h-40 overflow-visible"
                  role="img"
                  aria-label="Six month contribution activity chart"
                >
                  <defs>
                    <linearGradient id="firstprBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#238636" stopOpacity="0.75" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = 18 + (1 - ratio) * 102;
                    return (
                      <line
                        key={ratio}
                        x1="28"
                        x2="412"
                        y1={y}
                        y2={y}
                        stroke="#21262d"
                        strokeDasharray={ratio === 0 ? '0' : '4 4'}
                      />
                    );
                  })}

                  {/* Y-axis max label */}
                  <text x="20" y="22" textAnchor="end" fontSize="10" fill="#6e7681" fontFamily="monospace">
                    {maxMonthVal}
                  </text>
                  <text x="20" y="123" textAnchor="end" fontSize="10" fill="#6e7681" fontFamily="monospace">
                    0
                  </text>

                  {/* Bars */}
                  {metrics.timeline.map((m, i) => {
                    const slotW = 64;
                    const barW = 34;
                    const x = 36 + i * slotW;
                    const rawH = m.total > 0 ? Math.max(8, Math.round((m.total / maxMonthVal) * 100)) : 4;
                    const y = 120 - rawH;
                    const isHovered = hoveredMonth?.key === m.key;
                    return (
                      <g
                        key={m.key}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredMonth(m)}
                        onMouseLeave={() => setHoveredMonth(null)}
                      >
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={rawH}
                          rx="6"
                          fill={m.total > 0 ? 'url(#firstprBarGrad)' : '#21262d'}
                          opacity={hoveredMonth && !isHovered ? 0.55 : 1}
                        />
                        {m.total > 0 && (
                          <text
                            x={x + barW / 2}
                            y={y - 5}
                            textAnchor="middle"
                            fontSize="10"
                            fill="#e6edf3"
                            fontFamily="monospace"
                          >
                            {m.total}
                          </text>
                        )}
                        <text
                          x={x + barW / 2}
                          y="138"
                          textAnchor="middle"
                          fontSize="11"
                          fill={isHovered ? '#22d3ee' : '#8b949e'}
                        >
                          {m.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {metrics.timelineTotal === 0 && (
                  <p className="mt-2 text-center text-[11px] text-[#6e7681]">
                    No dated events yet — bookmark issues or connect your GitHub username in Profile to chart your live activity.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8b949e]">
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
                    PRs &amp; Saved
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#3fb950]" />
                    Active Growth
                  </span>
                </span>
                <span className="font-mono text-[#c9d1d9]">
                  {activeUsername ? `Synced with @${activeUsername}` : 'Local mode'}
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: Workflow Status Breakdown */}
          {chartTab === 'workflow' && (
            <div className="space-y-3 rounded-lg border border-[#21262d] bg-[#0d1117] p-4">
              {workflowBars.map((bar) => {
                const widthPct = bar.count === 0 ? 3 : Math.max(10, Math.round((bar.count / maxWorkflow) * 100));
                return (
                  <button
                    key={bar.label}
                    type="button"
                    onClick={() => onNavigate('my-contributions')}
                    className="w-full text-left space-y-1.5 group"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-[#c9d1d9] group-hover:text-cyan-300">
                        <span className={`h-2 w-2 rounded-full ${bar.dot}`} />
                        {bar.label}
                      </span>
                      <span className="font-mono font-semibold text-[#e6edf3]">
                        {bar.count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-[#161b22] overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${bar.color} transition-all duration-500`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
              <div className="pt-2 border-t border-[#21262d] flex items-center justify-between text-[11px] text-[#8b949e]">
                <span>Total tracked issues: {savedIssues.length}</span>
                <span className="text-cyan-400">Click any row to manage →</span>
              </div>
            </div>
          )}

          {/* TAB 3: Live GitHub Labels SVG Donut */}
          {chartTab === 'labels' && (
            <div className="rounded-lg border border-[#21262d] bg-[#0d1117] p-4 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90" role="img" aria-label="GitHub issue labels donut chart">
                  <circle cx="60" cy="60" r={donutRadius} fill="none" stroke="#161b22" strokeWidth="14" />
                  <circle
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="14"
                    strokeDasharray={`${gfiDash} ${donutCirc}`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke="#3fb950"
                    strokeWidth="14"
                    strokeDasharray={`${hwDash} ${donutCirc}`}
                    strokeDashoffset={-gfiDash}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-sm font-bold text-[#e6edf3]">
                    {stats ? formatNumber(totalLabelIssues) : loading ? '…' : '—'}
                  </span>
                  <span className="text-[10px] text-[#8b949e]">Open</span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-3">
                <div className="rounded-md border border-cyan-400/25 bg-cyan-400/5 p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#e6edf3]">
                    <Tag className="h-4 w-4 text-cyan-400" />
                    good first issue
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-cyan-300">
                      {stats ? formatNumber(gfiCount) : loading ? '…' : '—'}
                    </div>
                    <div className="text-[10px] text-[#8b949e]">{stats ? `${gfiPct}%` : '—'}</div>
                  </div>
                </div>

                <div className="rounded-md border border-[#2ea043]/30 bg-[#238636]/10 p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#e6edf3]">
                    <HelpCircle className="h-4 w-4 text-[#3fb950]" />
                    help wanted
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold text-[#3fb950]">
                      {stats ? formatNumber(hwCount) : loading ? '…' : '—'}
                    </div>
                    <div className="text-[10px] text-[#8b949e]">{stats ? `${hwPct}%` : '—'}</div>
                  </div>
                </div>

                <div className="text-[11px] text-[#8b949e]">
                  {stats?.languageFilter
                    ? `Filtered by language: ${stats.languageFilter}`
                    : 'Live counts across all public GitHub repositories.'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Learning Progress Circular Ring Card */}
        <div className="lg:col-span-5 rounded-xl border border-[#30363d] bg-[#161b22] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
                <GraduationCap className="h-4 w-4 text-[#3fb950]" />
                Learning Progress
              </h3>
              <p className="mt-0.5 text-xs text-[#8b949e]">
                Master the Git fork, branch &amp; PR workflow.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 py-1">
            {/* Circular SVG Ring */}
            <div className="relative h-32 w-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 128 128" className="h-32 w-32 -rotate-90" role="img" aria-label={`Learning progress ${metrics.learningPct}%`}>
                <defs>
                  <linearGradient id="learningRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="100%" stopColor="#3fb950" />
                  </linearGradient>
                </defs>
                <circle cx="64" cy="64" r={ringRadius} fill="none" stroke="#21262d" strokeWidth="11" />
                <circle
                  cx="64"
                  cy="64"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#learningRingGrad)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-bold text-[#e6edf3]">
                  {metrics.learningPct}%
                </span>
                <span className="text-[10px] text-[#8b949e]">Complete</span>
              </div>
            </div>

            {/* Breakdown */}
            <div className="flex-1 w-full space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#c9d1d9]">Contribution Guide</span>
                  <span className="font-mono text-cyan-300">
                    {metrics.doneSteps}/{metrics.totalSteps}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#21262d] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                    style={{
                      width: `${metrics.totalSteps ? Math.round((metrics.doneSteps / metrics.totalSteps) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#c9d1d9]">PR Quality Checklist</span>
                  <span className="font-mono text-[#3fb950]">
                    {metrics.doneChecks}/{metrics.totalChecks}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#21262d] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#3fb950] transition-all duration-500"
                    style={{
                      width: `${metrics.totalChecks ? Math.round((metrics.doneChecks / metrics.totalChecks) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md border border-[#21262d] bg-[#0d1117] px-3 py-2 text-xs">
                <span className="text-[#8b949e]">Issue Guides Completed</span>
                <span className="font-mono font-semibold text-[#e6edf3]">
                  {metrics.finishedIssueChecklists}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('contribution-guide')}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2ea043]/40 bg-[#238636]/15 px-3 py-2 text-xs font-semibold text-[#3fb950] hover:bg-[#238636]/25 transition-colors"
          >
            {metrics.learningPct >= 100 ? 'Review Guide' : 'Continue Learning'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Bottom Row: Recent Activities Timeline + Live GitHub Label Radar */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Recent Activities Timeline */}
        <div className="lg:col-span-7 rounded-xl border border-[#30363d] bg-[#161b22] p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
              <Clock className="h-4 w-4 text-cyan-400" />
              Recent Activities
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('my-contributions')}
              className="text-xs font-medium text-cyan-400 hover:underline"
            >
              View all →
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-[#30363d] bg-[#0d1117] px-5 py-8 text-center">
              <Activity className="h-7 w-7 text-cyan-400/70 mb-2" />
              <p className="text-sm font-medium text-[#e6edf3]">No activity recorded yet</p>
              <p className="mt-1 text-xs text-[#8b949e] max-w-sm">
                Save an issue from Explore Issues or connect your GitHub username in Profile to populate your live timeline.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="mt-3 rounded-md bg-[#238636] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2ea043]"
              >
                Find Your First Issue
              </button>
            </div>
          ) : (
            <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[#21262d]">
              {recentActivities.map((act) => {
                const nodeColor =
                  act.tone === 'green'
                    ? 'bg-[#3fb950] ring-[#3fb950]/20'
                    : act.tone === 'cyan'
                    ? 'bg-cyan-400 ring-cyan-400/20'
                    : 'bg-[#58a6ff] ring-[#58a6ff]/20';
                const badgeClass =
                  act.tone === 'green'
                    ? 'border-[#2ea043]/40 bg-[#238636]/20 text-[#3fb950]'
                    : act.tone === 'cyan'
                    ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-300'
                    : 'border-[#388bfd]/40 bg-[#1f6feb]/15 text-[#58a6ff]';
                const RowIcon =
                  act.kind === 'pr'
                    ? GitPullRequest
                    : act.kind === 'bookmark'
                    ? Bookmark
                    : CircleDot;

                return (
                  <div
                    key={act.id}
                    className="relative rounded-lg border border-[#21262d] bg-[#0d1117] px-3.5 py-2.5 hover:border-[#30363d] transition-colors flex items-start justify-between gap-3"
                  >
                    <span
                      className={`absolute -left-[17px] top-4 h-2.5 w-2.5 rounded-full ring-4 ${nodeColor}`}
                      aria-hidden="true"
                    />
                    <div className="flex items-start gap-2.5 min-w-0">
                      <RowIcon className="h-4 w-4 shrink-0 mt-0.5 text-[#8b949e]" />
                      <div className="min-w-0">
                        {act.href ? (
                          <a
                            href={act.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#e6edf3] hover:text-cyan-300 hover:underline max-w-full"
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
                        <div className="mt-0.5 text-[11px] font-mono text-[#8b949e] truncate">
                          {act.meta}
                          {act.time ? ` · ${formatRelativeTime(act.time)}` : ''}
                        </div>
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

        {/* Live GitHub Opportunity Radar */}
        <div className="lg:col-span-5 rounded-xl border border-[#30363d] bg-[#161b22] p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
              <Tag className="h-4 w-4 text-[#3fb950]" />
              Live GitHub Issue Radar
            </h3>
            <p className="mt-0.5 text-xs text-[#8b949e]">
              Real open beginner-friendly issues available right now.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-cyan-400/25 bg-[#0d1117] p-3.5">
              <div className="text-[11px] text-cyan-300 font-medium">good first issue</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#e6edf3]">
                {stats ? formatNumber(gfiCount) : loading ? '…' : '—'}
              </div>
              <div className="mt-1 text-[10px] text-[#6e7681]">
                {stats ? `${gfiPct}% of tracked` : 'Loading live count'}
              </div>
            </div>

            <div className="rounded-lg border border-[#2ea043]/30 bg-[#0d1117] p-3.5">
              <div className="text-[11px] text-[#3fb950] font-medium">help wanted</div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#e6edf3]">
                {stats ? formatNumber(hwCount) : loading ? '…' : '—'}
              </div>
              <div className="mt-1 text-[10px] text-[#6e7681]">
                {stats ? `${hwPct}% of tracked` : 'Loading live count'}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#21262d]">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-cyan-300 transition-all duration-500"
                style={{ width: `${stats ? gfiPct : 50}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-[#238636] to-[#3fb950] transition-all duration-500"
                style={{ width: `${stats ? hwPct : 50}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#8b949e]">
              <span>
                Scope: {stats?.languageFilter || 'All Languages'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="text-cyan-400 hover:underline font-medium"
              >
                Filter issues →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Preferred Languages Picker */}
      <section className="rounded-xl border border-[#30363d] bg-[#161b22] p-5 space-y-3">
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
