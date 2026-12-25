import React from 'react';
import {
  Bookmark,
  ExternalLink,
  MessageSquare,
  ThumbsUp,
  Clock,
  GitBranch,
  Eye,
  BookOpen,
} from 'lucide-react';
import { LANGUAGE_COLORS } from '../data/guides.js';
import {
  formatRelativeTime,
  stripMarkdownPreview,
  getReadableTextColor,
  normalizeHex,
} from '../utils/format.js';

export default function IssueCard({
  issue,
  isSaved,
  onToggleSave,
  onInspect,
  onOpenRepoGuide,
  compact = false,
}) {
  const langColor = issue.language ? LANGUAGE_COLORS[issue.language] || '#8b949e' : null;
  const preview = stripMarkdownPreview(issue.body, compact ? 140 : 210);

  return (
    <article className="group flex flex-col justify-between rounded-lg border border-[#30363d] bg-[#161b22] p-4 transition-all hover:border-[#484f58] hover:bg-[#1c2128]">
      <div>
        {/* Repository & Meta Row */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 min-w-0 text-xs">
            <a
              href={issue.repository.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[#58a6ff] hover:underline truncate max-w-[260px]"
            >
              <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#8b949e]" />
              <span className="truncate">{issue.repository.fullName}</span>
            </a>
            <span className="text-[#6e7681]">#{issue.number}</span>
            {issue.language && (
              <span className="inline-flex items-center gap-1.5 text-[#8b949e]">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: langColor }}
                  aria-hidden="true"
                />
                {issue.language}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(issue)}
            aria-label={isSaved ? 'Remove from saved issues' : 'Save issue'}
            title={isSaved ? 'Saved — click to remove' : 'Save issue to My Contributions'}
            className={`shrink-0 rounded-md border p-1.5 transition-colors ${
              isSaved
                ? 'border-[#388bfd]/50 bg-[#1f6feb]/20 text-[#58a6ff]'
                : 'border-[#30363d] bg-[#0d1117] text-[#8b949e] hover:text-[#e6edf3] hover:border-[#8b949e]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Issue Title */}
        <h3 className="text-[15px] font-semibold leading-snug text-[#e6edf3] group-hover:text-[#58a6ff] transition-colors">
          <a
            href={issue.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            {issue.title}
          </a>
        </h3>

        {/* Description Preview */}
        <p className="mt-2 text-sm leading-relaxed text-[#8b949e] line-clamp-3">
          {preview}
        </p>

        {/* Labels */}
        {issue.labels?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {issue.labels.slice(0, 6).map((label) => {
              const bg = normalizeHex(label.color);
              const fg = getReadableTextColor(label.color);
              return (
                <span
                  key={label.id || label.name}
                  className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-tight border border-white/10"
                  style={{ backgroundColor: bg, color: fg }}
                  title={label.description || label.name}
                >
                  {label.name}
                </span>
              );
            })}
            {issue.labels.length > 6 && (
              <span className="inline-flex items-center rounded-full bg-[#21262d] px-2 py-0.5 text-[11px] text-[#8b949e]">
                +{issue.labels.length - 6}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer stats & actions */}
      <div className="mt-4 pt-3 border-t border-[#21262d] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8b949e]">
        <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1" title="Created">
            <Clock className="h-3.5 w-3.5 text-[#6e7681]" />
            {formatRelativeTime(issue.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1" title="Comments">
            <MessageSquare className="h-3.5 w-3.5 text-[#6e7681]" />
            {issue.comments}
          </span>
          {issue.reactions > 0 && (
            <span className="inline-flex items-center gap-1" title="Reactions">
              <ThumbsUp className="h-3.5 w-3.5 text-[#6e7681]" />
              {issue.reactions}
            </span>
          )}
          {issue.assigneeCount === 0 && (
            <span className="rounded-full bg-[#238636]/15 border border-[#2ea043]/30 px-1.5 py-0.5 text-[10px] font-medium text-[#3fb950]">
              Unassigned
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {onInspect && (
            <button
              type="button"
              onClick={() => onInspect(issue)}
              className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-2 py-1 text-[11px] font-medium text-[#e6edf3] hover:bg-[#30363d] transition-colors"
            >
              <Eye className="h-3 w-3" />
              Details
            </button>
          )}
          {onOpenRepoGuide && issue.repository.fullName && (
            <button
              type="button"
              onClick={() => onOpenRepoGuide(issue.repository.fullName)}
              className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#0d1117] px-2 py-1 text-[11px] font-medium text-[#8b949e] hover:text-[#e6edf3] hover:border-[#484f58] transition-colors"
              title="Inspect repository in Project Guide"
            >
              <BookOpen className="h-3 w-3" />
              Guide
            </button>
          )}
          <a
            href={issue.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-[#238636] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2ea043] transition-colors"
          >
            GitHub
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </article>
  );
}
