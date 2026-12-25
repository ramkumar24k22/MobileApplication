import React from 'react';
import { Menu, Search, ShieldCheck, ShieldAlert } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar.jsx';

export default function TopBar({
  activePage,
  onOpenMobile,
  quickSearch,
  onQuickSearchChange,
  onQuickSearchSubmit,
  apiHealth,
}) {
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage);
  const pageTitle =
    activePage === 'issue-details'
      ? 'Issue Details'
      : currentNav?.label || 'FirstPR';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[#21262d] bg-[#0d1117]/90 backdrop-blur-md px-4 sm:px-6">
      <button
        type="button"
        onClick={onOpenMobile}
        aria-label="Open navigation menu"
        className="lg:hidden rounded-md border border-[#30363d] bg-[#161b22] p-2 text-[#e6edf3] hover:bg-[#21262d]"
      >
        <Menu className="h-4 w-4" />
      </button>

      <div className="min-w-0">
        <h1 className="text-base font-semibold text-[#e6edf3] truncate">{pageTitle}</h1>
      </div>

      <form
        onSubmit={onQuickSearchSubmit}
        className="hidden sm:flex flex-1 max-w-md ml-auto relative"
      >
        <Search className="h-4 w-4 text-[#6e7681] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={quickSearch}
          onChange={(e) => onQuickSearchChange(e.target.value)}
          placeholder="Search GitHub issues (press Enter)..."
          className="w-full rounded-md border border-[#30363d] bg-[#010409] pl-9 pr-3 py-1.5 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none focus:ring-1 focus:ring-[#58a6ff]"
        />
      </form>

      <div className="ml-auto sm:ml-0 flex items-center gap-2 shrink-0">
        {apiHealth && (
          <div
            title={
              apiHealth.authenticated
                ? 'Backend authenticated via server-side GITHUB_TOKEN'
                : 'Using public GitHub REST API (set GITHUB_TOKEN in server/.env for higher rate limits)'
            }
            className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
              apiHealth.authenticated
                ? 'border-[#2ea043]/40 bg-[#238636]/15 text-[#3fb950]'
                : 'border-[#30363d] bg-[#161b22] text-[#8b949e]'
            }`}
          >
            {apiHealth.authenticated ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5 text-[#d29922]" />
            )}
            <span>{apiHealth.authenticated ? 'API Authenticated' : 'Public API'}</span>
          </div>
        )}
      </div>
    </header>
  );
}
