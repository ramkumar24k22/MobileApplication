import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchHealth } from './api/client.js';
import { DEFAULT_PREFERENCES } from './data/guides.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import AIHelpAssistant from './components/AIHelpAssistant.jsx';
import LandingPage from './pages/LandingPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ExploreIssuesPage from './pages/ExploreIssuesPage.jsx';
import ProjectGuidePage from './pages/ProjectGuidePage.jsx';
import ContributionGuidePage from './pages/ContributionGuidePage.jsx';
import MyContributionsPage from './pages/MyContributionsPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import IssueDetailsPage from './pages/IssueDetailsPage.jsx';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [previousPage, setPreviousPage] = useState('explore');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [preferences, setPreferences] = useLocalStorage(
    'oss_starter_preferences',
    DEFAULT_PREFERENCES
  );
  const [savedIssues, setSavedIssues] = useLocalStorage('oss_starter_saved_issues', []);

  const [quickSearch, setQuickSearch] = useState('');
  const [exploreInitialQuery, setExploreInitialQuery] = useState('');
  const [guideRepoSlug, setGuideRepoSlug] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [apiHealth, setApiHealth] = useState(null);
  const [rateLimit, setRateLimit] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth({ signal: controller.signal })
      .then((data) => {
        setApiHealth(data);
        if (data?.rateLimit?.search) {
          setRateLimit(data.rateLimit.search);
        }
      })
      .catch(() => {
        // Handled per-view with ErrorState
      });
    return () => controller.abort();
  }, []);

  const savedIds = useMemo(
    () => new Set(savedIssues.map((item) => item.id)),
    [savedIssues]
  );

  const updatePreferences = useCallback(
    (partial) => {
      setPreferences((prev) => ({ ...prev, ...partial }));
    },
    [setPreferences]
  );

  const toggleSaveIssue = useCallback(
    (issue) => {
      setSavedIssues((prev) => {
        const exists = prev.some((item) => item.id === issue.id);
        if (exists) {
          return prev.filter((item) => item.id !== issue.id);
        }
        return [
          {
            ...issue,
            savedAt: new Date().toISOString(),
            trackingStatus: 'bookmarked',
            notes: '',
          },
          ...prev,
        ];
      });
    },
    [setSavedIssues]
  );

  const updateSavedIssue = useCallback(
    (issueId, updates) => {
      setSavedIssues((prev) =>
        prev.map((item) => (item.id === issueId ? { ...item, ...updates } : item))
      );
    },
    [setSavedIssues]
  );

  const removeSavedIssue = useCallback(
    (issueId) => {
      setSavedIssues((prev) => prev.filter((item) => item.id !== issueId));
    },
    [setSavedIssues]
  );

  const openIssueDetails = useCallback(
    (issue) => {
      if (!issue) return;
      setPreviousPage((prev) => (activePage === 'issue-details' ? prev : activePage));
      setSelectedIssue(issue);
      setActivePage('issue-details');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activePage]
  );

  const openRepoGuide = useCallback((slug) => {
    if (!slug) return;
    setGuideRepoSlug(slug);
    setActivePage('project-guide');
  }, []);

  const handleQuickSearchSubmit = (e) => {
    e.preventDefault();
    setExploreInitialQuery(quickSearch);
    setActivePage('explore');
  };

  const handleResetAllData = () => {
    setPreferences(DEFAULT_PREFERENCES);
    setSavedIssues([]);
    try {
      window.localStorage.removeItem('oss_starter_guide_steps');
      window.localStorage.removeItem('oss_starter_pr_checks');
      window.localStorage.removeItem('oss_starter_guide_repo');
      window.localStorage.removeItem('oss_starter_issue_progress_v1');
      window.localStorage.removeItem('oss_starter_student_profile');
    } catch {
      // Ignore storage errors
    }
  };

  if (activePage === 'landing') {
    return (
      <>
        <LandingPage
          onEnterApp={(page) => setActivePage(page || 'dashboard')}
          savedIds={savedIds}
          onToggleSave={toggleSaveIssue}
          onInspectIssue={openIssueDetails}
          onOpenRepoGuide={openRepoGuide}
          onRateLimit={setRateLimit}
        />
        <AIHelpAssistant githubUsername={preferences.githubUsername} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1117] text-[#e6edf3]">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        savedCount={savedIssues.length}
        githubUsername={preferences.githubUsername}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        rateLimit={rateLimit}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        <TopBar
          activePage={activePage}
          onOpenMobile={() => setMobileOpen(true)}
          quickSearch={quickSearch}
          onQuickSearchChange={setQuickSearch}
          onQuickSearchSubmit={handleQuickSearchSubmit}
          apiHealth={apiHealth}
        />

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6">
          {activePage === 'dashboard' && (
            <DashboardPage
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              savedIssues={savedIssues}
              savedIds={savedIds}
              onToggleSave={toggleSaveIssue}
              onInspectIssue={openIssueDetails}
              onOpenRepoGuide={openRepoGuide}
              onNavigate={setActivePage}
              onRateLimit={setRateLimit}
            />
          )}

          {activePage === 'explore' && (
            <ExploreIssuesPage
              preferences={preferences}
              initialQuery={exploreInitialQuery}
              onConsumeInitialQuery={() => setExploreInitialQuery('')}
              savedIds={savedIds}
              onToggleSave={toggleSaveIssue}
              onInspectIssue={openIssueDetails}
              onOpenRepoGuide={openRepoGuide}
              onRateLimit={setRateLimit}
            />
          )}

          {activePage === 'issue-details' && (
            <IssueDetailsPage
              issueRef={
                selectedIssue?.repository
                  ? {
                      owner: selectedIssue.repository.owner,
                      repo: selectedIssue.repository.name,
                      number: selectedIssue.number,
                    }
                  : null
              }
              initialIssue={selectedIssue}
              isSaved={selectedIssue ? savedIds.has(selectedIssue.id) : false}
              onToggleSave={toggleSaveIssue}
              onBack={() => setActivePage(previousPage || 'explore')}
              githubUsername={preferences.githubUsername}
              onUpdateUsername={(name) => updatePreferences({ githubUsername: name })}
              onRateLimit={setRateLimit}
            />
          )}

          {activePage === 'project-guide' && (
            <ProjectGuidePage
              initialRepoSlug={guideRepoSlug}
              savedIssues={savedIssues}
              savedIds={savedIds}
              onToggleSave={toggleSaveIssue}
              onInspectIssue={openIssueDetails}
              onRateLimit={setRateLimit}
            />
          )}

          {activePage === 'contribution-guide' && (
            <ContributionGuidePage
              githubUsername={preferences.githubUsername}
              savedIssues={savedIssues}
              onUpdateUsername={(name) => updatePreferences({ githubUsername: name })}
            />
          )}

          {activePage === 'my-contributions' && (
            <MyContributionsPage
              savedIssues={savedIssues}
              onUpdateSavedIssue={updateSavedIssue}
              onRemoveSavedIssue={removeSavedIssue}
              onInspectIssue={openIssueDetails}
              onOpenRepoGuide={openRepoGuide}
              onNavigate={setActivePage}
              githubUsername={preferences.githubUsername}
              onRateLimit={setRateLimit}
            />
          )}

          {activePage === 'profile' && (
            <ProfilePage
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              onResetAllData={handleResetAllData}
              savedIssues={savedIssues}
              apiHealth={apiHealth}
            />
          )}
        </main>
      </div>

      <AIHelpAssistant githubUsername={preferences.githubUsername} />
    </div>
  );
}
