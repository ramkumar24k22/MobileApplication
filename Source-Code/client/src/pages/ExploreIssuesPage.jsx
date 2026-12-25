import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Tag,
  Compass,
  RefreshCw,
} from 'lucide-react';
import { fetchIssues } from '../api/client.js';
import { AVAILABLE_LABELS, SORT_OPTIONS } from '../data/guides.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import LanguageSelector from '../components/LanguageSelector.jsx';
import IssueCard from '../components/IssueCard.jsx';
import { IssueSkeletonGrid } from '../components/LoadingState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';

export default function ExploreIssuesPage({
  preferences,
  initialQuery = '',
  onConsumeInitialQuery,
  savedIds,
  onToggleSave,
  onInspectIssue,
  onOpenRepoGuide,
  onRateLimit,
}) {
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [selectedLanguages, setSelectedLanguages] = useState(
    preferences.preferredLanguages || []
  );
  const [selectedLabels, setSelectedLabels] = useState(
    preferences.defaultLabels?.length > 0
      ? preferences.defaultLabels
      : ['good first issue', 'help wanted']
  );
  const [sort, setSort] = useState(preferences.defaultSort || 'newest');
  const [unassignedOnly, setUnassignedOnly] = useState(Boolean(preferences.unassignedOnly));
  const [perPage, setPerPage] = useState(preferences.perPage || 12);
  const [page, setPage] = useState(1);
  const [showLanguagePanel, setShowLanguagePanel] = useState(false);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const debouncedQuery = useDebouncedValue(searchInput, 450);

  useEffect(() => {
    if (initialQuery) {
      setSearchInput(initialQuery);
      setPage(1);
      onConsumeInitialQuery?.();
    }
  }, [initialQuery, onConsumeInitialQuery]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, selectedLanguages.join(','), selectedLabels.join(','), sort, unassignedOnly, perPage]);

  const loadIssues = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchIssues(
          {
            query: debouncedQuery,
            languages: selectedLanguages,
            labels: selectedLabels.length > 0 ? selectedLabels : ['good first issue'],
            state: 'open',
            sort,
            unassignedOnly,
            page,
            perPage,
          },
          { signal }
        );
        setResult(data);
        if (data.rateLimit) onRateLimit?.(data.rateLimit);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [debouncedQuery, selectedLanguages.join(','), selectedLabels.join(','), sort, unassignedOnly, page, perPage]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadIssues(controller.signal);
    return () => controller.abort();
  }, [loadIssues, reloadTick]);

  const toggleLabel = (labelId) => {
    setSelectedLabels((prev) => {
      if (prev.includes(labelId)) {
        if (prev.length === 1) return prev; // Keep at least one label active
        return prev.filter((l) => l !== labelId);
      }
      return [...prev, labelId];
    });
  };

  const resetFilters = () => {
    setSearchInput('');
    setSelectedLanguages([]);
    setSelectedLabels(['good first issue', 'help wanted']);
    setSort('newest');
    setUnassignedOnly(false);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 text-[#6e7681] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search keywords, frameworks, error messages..."
              aria-label="Search GitHub issues"
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] pl-9 pr-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none focus:ring-1 focus:ring-[#58a6ff]"
            />
          </div>

          {/* Sort dropdown */}
          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort issues"
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-[#58a6ff] focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Page size */}
          <div className="md:col-span-3 flex gap-2">
            <select
              value={perPage}
              onChange={(e) => setPerPage(Number(e.target.value))}
              aria-label="Issues per page"
              className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] focus:border-[#58a6ff] focus:outline-none"
            >
              <option value={8}>8 / page</option>
              <option value={12}>12 / page</option>
              <option value={20}>20 / page</option>
              <option value={30}>30 / page</option>
            </select>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              title="Refresh results"
              aria-label="Refresh results"
              className="rounded-md border border-[#30363d] bg-[#21262d] px-3 text-[#e6edf3] hover:bg-[#30363d]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Label chips + toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#8b949e] mr-1">
              <Tag className="h-3.5 w-3.5" />
              Labels:
            </span>
            {AVAILABLE_LABELS.map((lbl) => {
              const active = selectedLabels.includes(lbl.id);
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => toggleLabel(lbl.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-transparent text-white shadow-sm'
                      : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                  style={active ? { backgroundColor: lbl.color } : undefined}
                >
                  {lbl.label}
                </button>
              );
            })}

            <label className="ml-2 inline-flex items-center gap-2 cursor-pointer text-xs text-[#c9d1d9] select-none">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(e) => setUnassignedOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#30363d] bg-[#0d1117] accent-[#238636]"
              />
              Unassigned only
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLanguagePanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                showLanguagePanel || selectedLanguages.length > 0
                  ? 'border-[#388bfd]/50 bg-[#1f6feb]/15 text-[#58a6ff]'
                  : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Languages
              {selectedLanguages.length > 0 && (
                <span className="rounded-full bg-[#1f6feb] px-1.5 py-0.5 text-[10px] text-white">
                  {selectedLanguages.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#0d1117] px-2.5 py-1.5 text-xs text-[#8b949e] hover:text-[#e6edf3]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Collapsible Language Selector */}
        {showLanguagePanel && (
          <div className="pt-3 border-t border-[#21262d] space-y-2">
            <div className="flex items-center justify-between text-xs text-[#8b949e]">
              <span>Filter by programming language (multiple languages merge top matches):</span>
              {selectedLanguages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedLanguages([])}
                  className="text-[#58a6ff] hover:underline"
                >
                  All languages
                </button>
              )}
            </div>
            <LanguageSelector
              compact
              selected={selectedLanguages}
              onChange={setSelectedLanguages}
            />
          </div>
        )}
      </section>

      {/* Results Header */}
      {!loading && !error && result && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8b949e]">
          <div>
            Found{' '}
            <span className="font-mono font-semibold text-[#e6edf3]">
              {result.totalCount.toLocaleString()}
            </span>{' '}
            open matching issues on GitHub
            {result.cached && (
              <span className="ml-2 rounded-full border border-[#30363d] bg-[#161b22] px-2 py-0.5 text-[10px] text-[#8b949e]">
                Cached
              </span>
            )}
          </div>
          {selectedLanguages.length > 0 && (
            <div className="text-[#8b949e]">
              Languages: <span className="text-[#e6edf3]">{selectedLanguages.join(', ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Results Body */}
      {loading && <IssueSkeletonGrid count={Math.min(perPage, 8)} />}

      {!loading && error && (
        <ErrorState
          title="GitHub issue search failed"
          error={error}
          onRetry={() => setReloadTick((t) => t + 1)}
        />
      )}

      {!loading && !error && result && result.items.length === 0 && (
        <EmptyState
          icon={Compass}
          title="No issues matched your filters"
          description="Try broadening your search keywords, enabling both labels, or turning off the unassigned filter."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-md border border-[#30363d] bg-[#21262d] px-4 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
            >
              Reset all filters
            </button>
          }
        />
      )}

      {!loading && !error && result && result.items.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {result.items.map((issue) => (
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

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            totalCount={result.totalCount}
            accessibleTotal={result.accessibleTotal}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            disabled={loading}
          />
        </>
      )}
    </div>
  );
}
