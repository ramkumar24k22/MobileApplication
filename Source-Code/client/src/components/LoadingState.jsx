import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading from GitHub API…' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-[#8b949e]" role="status">
      <Loader2 className="h-4 w-4 animate-spin text-[#58a6ff]" />
      <span>{label}</span>
    </div>
  );
}

export function IssueSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading issues">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-3.5 w-44 rounded skeleton-shimmer" />
            <div className="h-7 w-7 rounded skeleton-shimmer" />
          </div>
          <div className="h-4 w-5/6 rounded skeleton-shimmer" />
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded skeleton-shimmer" />
            <div className="h-3 w-4/5 rounded skeleton-shimmer" />
          </div>
          <div className="flex gap-2 pt-1">
            <div className="h-5 w-24 rounded-full skeleton-shimmer" />
            <div className="h-5 w-20 rounded-full skeleton-shimmer" />
          </div>
          <div className="pt-3 border-t border-[#21262d] flex justify-between">
            <div className="h-3 w-28 rounded skeleton-shimmer" />
            <div className="h-6 w-20 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}
