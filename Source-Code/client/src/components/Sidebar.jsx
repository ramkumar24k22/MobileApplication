import React from 'react';
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  GitPullRequest,
  BookmarkCheck,
  User,
  Github,
  X,
  Home,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'explore', label: 'Explore Issues', icon: Compass },
  { id: 'project-guide', label: 'Project Guide', icon: BookOpen },
  { id: 'contribution-guide', label: 'Contribution Guide', icon: GitPullRequest },
  { id: 'my-contributions', label: 'My Contributions', icon: BookmarkCheck },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function Sidebar({
  activePage,
  onNavigate,
  savedCount,
  githubUsername,
  mobileOpen,
  onCloseMobile,
  rateLimit,
}) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#010409] border-r border-[#21262d]">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-[#21262d]">
        <button
          type="button"
          onClick={() => {
            onNavigate('landing');
            onCloseMobile?.();
          }}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#161b22] border border-[#30363d] text-[#e6edf3] group-hover:border-[#58a6ff] transition-colors">
            <Github className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#e6edf3] leading-tight truncate">
              FirstPR
            </div>
            <div className="text-[11px] text-[#8b949e] leading-tight">
              Student Issue Finder
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-md p-1.5 text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#161b22]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#6e7681]">
          Workspace
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile?.();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#161b22] text-[#e6edf3] border border-[#30363d] shadow-sm'
                  : 'text-[#8b949e] border border-transparent hover:text-[#e6edf3] hover:bg-[#161b22]/60'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#58a6ff]' : 'text-[#8b949e]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'my-contributions' && savedCount > 0 && (
                <span className="inline-flex items-center justify-center rounded-full bg-[#21262d] px-2 py-0.5 text-[11px] font-medium text-[#e6edf3]">
                  {savedCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#21262d]">
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              onCloseMobile?.();
            }}
            className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#161b22]/60 transition-colors"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Landing Page</span>
          </button>
        </div>
      </nav>

      {/* Bottom Status Card */}
      <div className="p-3 border-t border-[#21262d] space-y-2.5">
        {rateLimit?.remaining !== null && rateLimit?.remaining !== undefined && (
          <div className="rounded-md bg-[#0d1117] border border-[#21262d] px-3 py-2 text-xs">
            <div className="flex items-center justify-between text-[#8b949e]">
              <span>GitHub API Quota</span>
              <span
                className={
                  rateLimit.remaining <= 3
                    ? 'text-[#f85149] font-mono font-medium'
                    : 'text-[#3fb950] font-mono font-medium'
                }
              >
                {rateLimit.remaining}/{rateLimit.limit ?? '?'}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#21262d] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  rateLimit.remaining <= 3 ? 'bg-[#f85149]' : 'bg-[#238636]'
                }`}
                style={{
                  width: `${
                    rateLimit.limit
                      ? Math.max(4, Math.min(100, (rateLimit.remaining / rateLimit.limit) * 100))
                      : 50
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onNavigate('profile');
            onCloseMobile?.();
          }}
          className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-[#161b22] transition-colors"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#21262d] border border-[#30363d] text-xs font-semibold text-[#e6edf3]">
            {githubUsername ? githubUsername.slice(0, 1).toUpperCase() : <User className="h-3.5 w-3.5 text-[#8b949e]" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-[#e6edf3] truncate">
              {githubUsername ? `@${githubUsername}` : 'Student Profile'}
            </div>
            <div className="text-[11px] text-[#8b949e] truncate">
              Preferences saved locally
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
