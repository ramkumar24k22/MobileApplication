import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  page,
  totalPages,
  totalCount,
  accessibleTotal,
  onPageChange,
  disabled = false,
}) {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    const pages = [];
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(1, end - maxButtons + 1);
    }
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#21262d]">
      <p className="text-xs text-[#8b949e]">
        Page <span className="font-mono text-[#e6edf3]">{page}</span> of{' '}
        <span className="font-mono text-[#e6edf3]">{totalPages}</span>
        {typeof totalCount === 'number' && totalCount > accessibleTotal && (
          <span className="ml-1.5 text-[#6e7681]">
            (GitHub caps search browsing at the first {accessibleTotal.toLocaleString()} of{' '}
            {totalCount.toLocaleString()} matches)
          </span>
        )}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#21262d] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>

        {pageNumbers[0] > 1 && (
          <>
            <button
              type="button"
              onClick={() => onPageChange(1)}
              disabled={disabled}
              className="rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 text-xs text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]"
            >
              1
            </button>
            {pageNumbers[0] > 2 && <span className="px-1 text-xs text-[#6e7681]">…</span>}
          </>
        )}

        {pageNumbers.map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            disabled={disabled}
            aria-current={num === page ? 'page' : undefined}
            className={`rounded-md border px-2.5 py-1.5 text-xs font-mono font-medium transition-colors ${
              num === page
                ? 'border-[#388bfd] bg-[#1f6feb] text-white'
                : 'border-[#30363d] bg-[#161b22] text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]'
            }`}
          >
            {num}
          </button>
        ))}

        {pageNumbers[pageNumbers.length - 1] < totalPages && (
          <>
            {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
              <span className="px-1 text-xs text-[#6e7681]">…</span>
            )}
            <button
              type="button"
              onClick={() => onPageChange(totalPages)}
              disabled={disabled}
              className="rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 text-xs text-[#8b949e] hover:bg-[#21262d] hover:text-[#e6edf3]"
            >
              {totalPages}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#21262d] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
