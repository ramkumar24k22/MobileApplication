import React, { useEffect, useState, useCallback } from 'react';
import {
  Compass,
  Bookmark,
  Tag,
  HelpCircle,
  ArrowRight,
  RefreshCw,
  Code2,
} from 'lucide-react';
import { fetchIssueStats, fetchIssues } from '../api/client.js';
import { formatNumber } from '../utils/format.js';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const selectedLanguages = preferences.preferredLanguages || [];

  const loadDashboard = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const statsLangs = selectedLanguages.length === 1 ? selectedLanguages : [];
        const [statsRes, issuesRes] = await Promise.all([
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
        ]);
        setStats(statsRes);
        setIssues(issuesRes.items || []);
        if (issuesRes.rateLimit) onRateLimit?.(issuesRes.rateLimit);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [selectedLanguages.join(','), (preferences.defaultLabels || []).join(','), preferences.unassignedOnly]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard, reloadTick]);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-xl border border-[#30363d] bg-gradient-to-r from-[#161b22] via-[#161b22] to-[#0d1117] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#e6edf3]">
              {preferences.githubUsername
                ? `Welcome back, @${preferences.githubUsername}`
                : 'Welcome to FirstPR'}
            </h2>
            <p className="mt-1 text-sm text-[#8b949e] max-w-2xl">
              Discover live GitHub issues matched to your preferred languages, save tasks you want to solve, and follow guided PR workflows.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2ea043]"
            >
              Explore Issues
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Metrics Grid */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Good First Issues</span>
            <Tag className="h-4 w-4 text-[#a371f7]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {stats ? formatNumber(stats.goodFirstIssueCount) : loading ? '…' : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            {stats?.languageFilter ? `Filtered: ${stats.languageFilter}` : 'Open across GitHub'}
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Help Wanted</span>
            <HelpCircle className="h-4 w-4 text-[#3fb950]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {stats ? formatNumber(stats.helpWantedCount) : loading ? '…' : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            {stats?.languageFilter ? `Filtered: ${stats.languageFilter}` : 'Open across GitHub'}
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Preferred Languages</span>
            <Code2 className="h-4 w-4 text-[#58a6ff]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {selectedLanguages.length}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681] truncate">
            {selectedLanguages.length > 0 ? selectedLanguages.join(', ') : 'All languages'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('my-contributions')}
          className="text-left rounded-lg border border-[#30363d] bg-[#161b22] p-4 hover:border-[#58a6ff] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Saved Issues</span>
            <Bookmark className="h-4 w-4 text-[#d29922]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-[#e6edf3]">
            {savedIssues.length}
          </div>
          <div className="mt-1 text-[11px] text-[#58a6ff]">Stored in localStorage →</div>
        </button>
      </section>

      {/* Preferred Languages Picker */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#e6edf3]">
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
            className="inline-flex items-center gap-1 text-xs font-medium text-[#58a6ff] hover:underline"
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
