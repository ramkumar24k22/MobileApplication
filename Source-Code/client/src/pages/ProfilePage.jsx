import React, { useState, useEffect } from 'react';
import {
  User,
  Check,
  Download,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import { fetchGitHubUser } from '../api/client.js';
import { AVAILABLE_LABELS, SORT_OPTIONS } from '../data/guides.js';
import LanguageSelector from '../components/LanguageSelector.jsx';

export default function ProfilePage({
  preferences,
  onUpdatePreferences,
  onResetAllData,
  savedIssues,
  apiHealth,
}) {
  const [usernameInput, setUsernameInput] = useState(preferences.githubUsername || '');
  const [ghProfile, setGhProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [savedToast, setSavedToast] = useState(false);

  const loadGitHubProfile = async (username) => {
    const clean = (username || '').trim();
    if (!clean) {
      setGhProfile(null);
      setProfileError(null);
      return;
    }
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const profile = await fetchGitHubUser(clean);
      setGhProfile(profile);
    } catch (err) {
      setGhProfile(null);
      setProfileError(err.message);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    if (preferences.githubUsername) {
      loadGitHubProfile(preferences.githubUsername);
    }
  }, [preferences.githubUsername]);

  const showSavedFeedback = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  const handleSaveUsername = (e) => {
    e.preventDefault();
    const clean = usernameInput.trim().replace(/^@/, '');
    onUpdatePreferences({ githubUsername: clean });
    showSavedFeedback();
  };

  const toggleDefaultLabel = (labelId) => {
    const current = preferences.defaultLabels || [];
    if (current.includes(labelId)) {
      if (current.length === 1) return;
      onUpdatePreferences({ defaultLabels: current.filter((l) => l !== labelId) });
    } else {
      onUpdatePreferences({ defaultLabels: [...current, labelId] });
    }
    showSavedFeedback();
  };

  const exportLocalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      preferences,
      savedIssues,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'firstpr-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#e6edf3]">Profile &amp; Preferences</h2>
          <p className="text-sm text-[#8b949e]">
            All preferences are stored privately in your browser using localStorage.
          </p>
        </div>
        {savedToast && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#2ea043]/40 bg-[#238636]/20 px-3 py-1 text-xs font-medium text-[#3fb950]">
            <Check className="h-3.5 w-3.5" />
            Preferences saved
          </span>
        )}
      </div>

      {/* GitHub Username Card */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-[#58a6ff]" />
          <h3 className="text-sm font-semibold text-[#e6edf3]">GitHub Account Lookup</h3>
        </div>
        <p className="text-xs text-[#8b949e]">
          Optionally connect your public GitHub username to fetch your real avatar, repo count, and pull request history (no OAuth or password required).
        </p>

        <form onSubmit={handleSaveUsername} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={usernameInput}
            onChange={(e) => setUsernameInput(e.target.value)}
            placeholder="e.g. octocat"
            className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] font-mono placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-md bg-[#238636] px-4 py-2 text-sm font-medium text-white hover:bg-[#2ea043]"
          >
            Save Username
          </button>
        </form>

        {loadingProfile && (
          <div className="flex items-center gap-2 text-xs text-[#8b949e]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#58a6ff]" />
            Fetching GitHub profile…
          </div>
        )}

        {profileError && (
          <div className="rounded-md border border-[#f85149]/30 bg-[#f85149]/10 px-3 py-2 text-xs text-[#f85149]">
            {profileError}
          </div>
        )}

        {ghProfile && !loadingProfile && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-[#21262d] bg-[#0d1117] p-4">
            <img
              src={ghProfile.avatarUrl}
              alt={ghProfile.login}
              className="h-14 w-14 rounded-full border border-[#30363d]"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-[#e6edf3]">{ghProfile.name}</span>
                <span className="font-mono text-xs text-[#8b949e]">@{ghProfile.login}</span>
              </div>
              {ghProfile.bio && (
                <p className="mt-1 text-xs text-[#8b949e]">{ghProfile.bio}</p>
              )}
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#c9d1d9]">
                <span><strong>{ghProfile.publicRepos}</strong> public repos</span>
                <span><strong>{ghProfile.followers}</strong> followers</span>
                <span><strong>{ghProfile.following}</strong> following</span>
              </div>
            </div>
            <a
              href={ghProfile.htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
            >
              Profile
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </section>

      {/* Preferred Languages */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#e6edf3]">Preferred Programming Languages</h3>
        <p className="text-xs text-[#8b949e]">
          Used as the default filter on your Dashboard and Explore Issues pages.
        </p>
        <LanguageSelector
          selected={preferences.preferredLanguages || []}
          onChange={(langs) => {
            onUpdatePreferences({ preferredLanguages: langs });
            showSavedFeedback();
          }}
        />
      </section>

      {/* Default Search Filters */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#e6edf3]">Default Search Filters</h3>

        <div className="space-y-2">
          <div className="text-xs text-[#8b949e]">Default labels</div>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_LABELS.map((lbl) => {
              const active = (preferences.defaultLabels || []).includes(lbl.id);
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => toggleDefaultLabel(lbl.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    active
                      ? 'border-transparent text-white'
                      : 'border-[#30363d] bg-[#0d1117] text-[#8b949e]'
                  }`}
                  style={active ? { backgroundColor: lbl.color } : undefined}
                >
                  {lbl.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs">
            <span className="text-[#8b949e] block">Default sort order</span>
            <select
              value={preferences.defaultSort || 'newest'}
              onChange={(e) => {
                onUpdatePreferences({ defaultSort: e.target.value });
                showSavedFeedback();
              }}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[#8b949e] block">Results per page</span>
            <select
              value={preferences.perPage || 12}
              onChange={(e) => {
                onUpdatePreferences({ perPage: Number(e.target.value) });
                showSavedFeedback();
              }}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3]"
            >
              <option value={8}>8 issues</option>
              <option value={12}>12 issues</option>
              <option value={20}>20 issues</option>
              <option value={30}>30 issues</option>
            </select>
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#c9d1d9] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(preferences.unassignedOnly)}
            onChange={(e) => {
              onUpdatePreferences({ unassignedOnly: e.target.checked });
              showSavedFeedback();
            }}
            className="h-3.5 w-3.5 rounded accent-[#238636]"
          />
          Default to showing unassigned issues only
        </label>
      </section>

      {/* API Connection Status */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          {apiHealth?.authenticated ? (
            <ShieldCheck className="h-4 w-4 text-[#3fb950]" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-[#d29922]" />
          )}
          <h3 className="text-sm font-semibold text-[#e6edf3]">Backend GitHub API Security</h3>
        </div>
        <p className="text-xs text-[#8b949e] leading-relaxed">
          {apiHealth?.authenticated
            ? 'Your Express backend has a server-side GITHUB_TOKEN configured. Credentials are never sent to the browser.'
            : 'Running in public unauthenticated GitHub API mode. To unlock higher rate limits, set GITHUB_TOKEN inside Source-Code/server/.env (never inside client code).'}
        </p>
      </section>

      {/* Local Data Actions */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#e6edf3]">Local Storage Data</h3>
          <p className="text-xs text-[#8b949e]">
            Export a backup JSON or reset all saved issues and preferences.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportLocalData}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all local preferences and saved issues?')) {
                onResetAllData();
                setUsernameInput('');
                setGhProfile(null);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#f85149]/40 bg-[#f85149]/10 px-3 py-1.5 text-xs font-medium text-[#f85149] hover:bg-[#f85149]/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data
          </button>
        </div>
      </section>
    </div>
  );
}
