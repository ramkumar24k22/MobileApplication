import React from 'react';
import { AlertTriangle, RefreshCw, KeyRound } from 'lucide-react';

export default function ErrorState({
  title = 'Unable to load GitHub data',
  error,
  onRetry,
}) {
  const message = typeof error === 'string' ? error : error?.message || 'An unexpected error occurred.';
  const isRateLimit = error?.code === 'RATE_LIMIT_EXCEEDED' || error?.status === 429;
  const isServerDown = error?.code === 'SERVER_UNREACHABLE';

  return (
    <div
      role="alert"
      className="rounded-lg border border-[#f85149]/40 bg-[#f85149]/10 p-5 text-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-[#f85149] shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0 space-y-2">
          <h3 className="font-semibold text-[#e6edf3]">{title}</h3>
          <p className="text-[#c9d1d9] leading-relaxed">{message}</p>

          {isRateLimit && (
            <div className="flex items-start gap-2 rounded-md border border-[#d29922]/30 bg-[#d29922]/10 p-3 text-xs text-[#e3b341]">
              <KeyRound className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Tip: Add a personal access token as <code className="font-mono bg-black/30 px-1 rounded">GITHUB_TOKEN</code> inside{' '}
                <code className="font-mono bg-black/30 px-1 rounded">Source-Code/server/.env</code> and restart the backend to increase your rate limit securely.
              </span>
            </div>
          )}

          {isServerDown && (
            <p className="text-xs text-[#8b949e]">
              Run <code className="font-mono bg-[#0d1117] px-1.5 py-0.5 rounded border border-[#30363d]">npm run dev</code> inside <code className="font-mono">Source-Code/</code> to start both Express and Vite.
            </p>
          )}

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d] transition-colors mt-1"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
