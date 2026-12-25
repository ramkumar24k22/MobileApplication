import React, { useEffect, useState } from 'react';
import {
  Github,
  ArrowRight,
  Compass,
  BookOpen,
  GitPullRequest,
  ShieldCheck,
  Bookmark,
  Filter,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { fetchIssueStats, fetchIssues } from '../api/client.js';
import { formatNumber } from '../utils/format.js';
import IssueCard from '../components/IssueCard.jsx';
import { IssueSkeletonGrid } from '../components/LoadingState.jsx';

export default function LandingPage({
  onEnterApp,
  savedIds,
  onToggleSave,
  onInspectIssue,
  onOpenRepoGuide,
  onRateLimit,
}) {
  const [stats, setStats] = useState(null);
  const [previewIssues, setPreviewIssues] = useState([]);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    async function loadLivePreview() {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const [statsRes, issuesRes] = await Promise.all([
          fetchIssueStats([], { signal: controller.signal }),
          fetchIssues(
            {
              labels: ['good first issue'],
              sort: 'recently_updated',
              perPage: 4,
              page: 1,
            },
            { signal: controller.signal }
          ),
        ]);
        if (!mounted) return;
        setStats(statsRes);
        setPreviewIssues(issuesRes.items || []);
        if (issuesRes.rateLimit) onRateLimit?.(issuesRes.rateLimit);
      } catch (err) {
        if (err.name === 'AbortError' || !mounted) return;
        setPreviewError(err.message);
      } finally {
        if (mounted) setLoadingPreview(false);
      }
    }

    loadLivePreview();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  const features = [
    {
      icon: Compass,
      title: 'Real-Time GitHub Issue Discovery',
      description:
        'Live search backed directly by the GitHub REST API for open issues labelled "good first issue" and "help wanted". Zero dummy data.',
      accent: 'text-[#58a6ff]',
    },
    {
      icon: Filter,
      title: 'Smart Filtering, Sorting & Pagination',
      description:
        'Filter by preferred programming languages, labels, unassigned status, and keyword search with clean server-side pagination.',
      accent: 'text-[#3fb950]',
    },
    {
      icon: BookOpen,
      title: 'Interactive Project Guide',
      description:
        'Inspect any public repository’s live metadata, language breakdown, README, CONTRIBUTING.md, and starter issues before cloning.',
      accent: 'text-[#a371f7]',
    },
    {
      icon: GitPullRequest,
      title: 'Contribution Workflow Checklist',
      description:
        'Step-by-step guide from forking and branching to opening your first pull request with copy-ready Git commands.',
      accent: 'text-[#d29922]',
    },
    {
      icon: Bookmark,
      title: 'Saved Issues & Progress Tracker',
      description:
        'Bookmark promising issues, add personal notes, track status locally, and look up your real GitHub PRs and opened issues.',
      accent: 'text-[#58a6ff]',
    },
    {
      icon: ShieldCheck,
      title: 'Secure Proxy Architecture',
      description:
        'Optional GITHUB_TOKEN stays strictly in your Node.js/Express backend environment — never exposed to the browser.',
      accent: 'text-[#3fb950]',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#21262d] bg-[#0d1117]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363d] bg-[#161b22]">
              <Github className="h-4 w-4 text-[#e6edf3]" />
            </div>
            <span className="font-semibold tracking-tight text-[#e6edf3]">
              FirstPR
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#8b949e]">
            <a href="#features" className="hover:text-[#e6edf3] transition-colors">
              Features
            </a>
            <a href="#live-issues" className="hover:text-[#e6edf3] transition-colors">
              Live Issues
            </a>
            <button
              type="button"
              onClick={() => onEnterApp('contribution-guide')}
              className="hover:text-[#e6edf3] transition-colors"
            >
              Guide
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onEnterApp('explore')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-sm font-medium text-[#e6edf3] hover:bg-[#30363d] transition-colors"
            >
              Explore Issues
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('dashboard')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[#2ea043] transition-colors"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#21262d]">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[720px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(35,134,54,0.85) 0%, rgba(31,111,235,0.5) 55%, transparent 75%)',
          }}
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-20 sm:py-28 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#30363d] bg-[#161b22]/90 px-3.5 py-1 text-xs font-medium text-[#8b949e] mb-6">
            <Sparkles className="h-3.5 w-3.5 text-[#3fb950]" />
            <span>Powered by the real GitHub REST API</span>
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#e6edf3] leading-[1.1]">
            Start your open-source journey with{' '}
            <span className="bg-gradient-to-r from-[#58a6ff] via-[#a371f7] to-[#3fb950] bg-clip-text text-transparent">
              real beginner issues
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-[#8b949e] leading-relaxed">
            FirstPR helps students discover open GitHub issues labelled{' '}
            <code className="rounded bg-[#161b22] border border-[#30363d] px-1.5 py-0.5 text-sm font-mono text-[#a371f7]">
              good first issue
            </code>{' '}
            and{' '}
            <code className="rounded bg-[#161b22] border border-[#30363d] px-1.5 py-0.5 text-sm font-mono text-[#3fb950]">
              help wanted
            </code>
            , inspect repositories, and master the pull request workflow.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onEnterApp('dashboard')}
              className="inline-flex items-center gap-2 rounded-md bg-[#238636] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2ea043] transition-colors shadow-lg shadow-[#238636]/20"
            >
              Launch Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onEnterApp('explore')}
              className="inline-flex items-center gap-2 rounded-md border border-[#30363d] bg-[#161b22] px-5 py-2.5 text-sm font-semibold text-[#e6edf3] hover:bg-[#21262d] transition-colors"
            >
              <Compass className="h-4 w-4 text-[#58a6ff]" />
              Browse Live Issues
            </button>
          </div>

          {/* Live GitHub Stats Strip */}
          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-[#30363d] bg-[#161b22]/85 p-4 text-left">
              <div className="text-xs font-medium text-[#8b949e]">Open &ldquo;good first issue&rdquo;</div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-[#a371f7]">
                {stats ? formatNumber(stats.goodFirstIssueCount) : loadingPreview ? '…' : '—'}
              </div>
              <div className="mt-1 text-[11px] text-[#6e7681]">Live GitHub Search count</div>
            </div>

            <div className="rounded-lg border border-[#30363d] bg-[#161b22]/85 p-4 text-left">
              <div className="text-xs font-medium text-[#8b949e]">Open &ldquo;help wanted&rdquo;</div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-[#3fb950]">
                {stats ? formatNumber(stats.helpWantedCount) : loadingPreview ? '…' : '—'}
              </div>
              <div className="mt-1 text-[11px] text-[#6e7681]">Across active repositories</div>
            </div>

            <div className="rounded-lg border border-[#30363d] bg-[#161b22]/85 p-4 text-left">
              <div className="text-xs font-medium text-[#8b949e]">Dummy Data Used</div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-[#58a6ff]">0</div>
              <div className="mt-1 text-[11px] text-[#6e7681]">100% live REST API results</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#e6edf3]">
            Everything students need to land their first PR
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#8b949e]">
            Built with React, Tailwind CSS, Node.js, and Express — styled for clarity and speed.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 hover:border-[#484f58] transition-colors"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#30363d] bg-[#0d1117]">
                  <Icon className={`h-5 w-5 ${feat.accent}`} />
                </div>
                <h3 className="text-base font-semibold text-[#e6edf3]">{feat.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#8b949e]">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Preview Issues Section */}
      <section id="live-issues" className="border-t border-[#21262d] bg-[#010409]/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#e6edf3]">
                Live from GitHub right now
              </h2>
              <p className="mt-1.5 text-sm text-[#8b949e]">
                Recently updated open issues tagged <span className="font-mono text-[#a371f7]">good first issue</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEnterApp('explore')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#58a6ff] hover:underline"
            >
              Explore all issues
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>

          {loadingPreview && <IssueSkeletonGrid count={4} />}

          {!loadingPreview && previewError && (
            <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-6 text-sm text-[#8b949e]">
              Live preview could not load right now: {previewError}. Open the dashboard to retry or configure a GitHub token.
            </div>
          )}

          {!loadingPreview && !previewError && previewIssues.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {previewIssues.map((issue) => (
                <IssueCard
                  key={issue.id}
                  issue={issue}
                  compact
                  isSaved={savedIds.has(issue.id)}
                  onToggleSave={onToggleSave}
                  onInspect={onInspectIssue}
                  onOpenRepoGuide={(slug) => {
                    onOpenRepoGuide(slug);
                    onEnterApp('project-guide');
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#21262d] bg-[#010409] py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6e7681]">
          <div className="flex items-center gap-2">
            <Github className="h-4 w-4 text-[#8b949e]" />
            <span>FirstPR — React, Tailwind CSS, Node.js &amp; Express.js</span>
          </div>
          <div>Uses public GitHub REST API directly via secure server proxy.</div>
        </div>
      </footer>
    </div>
  );
}
