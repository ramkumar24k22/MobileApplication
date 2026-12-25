import React, { useEffect } from 'react';
import {
  X,
  ExternalLink,
  Bookmark,
  MessageSquare,
  ThumbsUp,
  Clock,
  GitBranch,
  BookOpen,
} from 'lucide-react';
import {
  formatRelativeTime,
  getReadableTextColor,
  normalizeHex,
} from '../utils/format.js';

export default function IssueDetailModal({
  issue,
  isSaved,
  onToggleSave,
  onOpenRepoGuide,
  onClose,
}) {
  useEffect(() => {
    if (!issue) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [issue, onClose]);

  if (!issue) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-modal-title"
      onClick={onClose}
    >
      <div
        className="flex flex-col max-h-[88vh] w-full max-w-3xl rounded-xl border border-[#30363d] bg-[#161b22] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#21262d] p-5 bg-[#0d1117]">
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2 text-xs text-[#8b949e] mb-1.5">
              <a
                href={issue.repository.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[#58a6ff] hover:underline"
              >
                <GitBranch className="h-3.5 w-3.5" />
                {issue.repository.fullName}
              </a>
              <span>#{issue.number}</span>
              <span className="rounded-full border border-[#2ea043]/40 bg-[#238636]/20 px-2 py-0.5 text-[11px] font-medium text-[#3fb950] capitalize">
                {issue.state}
              </span>
            </div>
            <h2 id="issue-modal-title" className="text-lg font-semibold text-[#e6edf3] leading-snug">
              {issue.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="shrink-0 rounded-md p-1.5 text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#21262d]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#8b949e]">
            {issue.author && (
              <a
                href={issue.author.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-[#e6edf3]"
              >
                <img
                  src={issue.author.avatarUrl}
                  alt={issue.author.login}
                  className="h-5 w-5 rounded-full border border-[#30363d]"
                />
                <span>@{issue.author.login}</span>
              </a>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Opened {formatRelativeTime(issue.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {issue.comments} comments
            </span>
            <span className="inline-flex items-center gap-1">
              <ThumbsUp className="h-3.5 w-3.5" />
              {issue.reactions} reactions
            </span>
          </div>

          {/* Labels */}
          {issue.labels?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {issue.labels.map((label) => (
                <span
                  key={label.id || label.name}
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border border-white/10"
                  style={{
                    backgroundColor: normalizeHex(label.color),
                    color: getReadableTextColor(label.color),
                  }}
                >
                  {label.name}
                </span>
              ))}
            </div>
          )}

          {/* Raw safe text description */}
          <div className="rounded-lg border border-[#30363d] bg-[#0d1117] p-4">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#6e7681]">
              Issue Description (Plain Text View)
            </div>
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[#c9d1d9]">
              {issue.body?.trim()
                ? issue.body
                : 'No description text was provided by the author. Open on GitHub for full context.'}
            </pre>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#21262d] bg-[#0d1117] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(issue)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                isSaved
                  ? 'border-[#388bfd]/50 bg-[#1f6feb]/20 text-[#58a6ff]'
                  : 'border-[#30363d] bg-[#21262d] text-[#e6edf3] hover:bg-[#30363d]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save Issue'}
            </button>
            {onOpenRepoGuide && issue.repository.fullName && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRepoGuide(issue.repository.fullName);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open Project Guide
              </button>
            )}
          </div>

          <a
            href={issue.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#2ea043] transition-colors"
          >
            View on GitHub
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
