import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownUp,
  ArrowRight,
  AtSign,
  Bookmark,
  BookmarkCheck,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Code2,
  Compass,
  ExternalLink,
  FileCode2,
  Filter,
  GraduationCap,
  GitFork,
  Github,
  Heart,
  Layers3,
  Lightbulb,
  LoaderCircle,
  MapPin,
  Menu,
  Pencil,
  RefreshCw,
  Search,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  X,
} from 'lucide-react';

const LANGUAGES = [
  'C', 'C++', 'C#', 'CSS', 'Go', 'HTML', 'Java', 'JavaScript',
  'Kotlin', 'PHP', 'Python', 'Ruby', 'Rust', 'Swift', 'TypeScript',
];
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Layers3 },
  { id: 'explore', label: 'Explore Issues', icon: Compass },
  { id: 'project-guide', label: 'Project Guide', icon: FileCode2 },
  { id: 'contribution-guide', label: 'Contribution Guide', icon: Lightbulb },
  { id: 'contributions', label: 'My Contributions', icon: Bookmark },
  { id: 'profile', label: 'Profile', icon: Settings2 },
];
const STORAGE_KEYS = {
  languages: 'opensource-starter:languages',
  saved: 'opensource-starter:saved-issues',
};
const STUDENT_PROFILE_KEY = 'opensource-starter:student-profile';
const EMPTY_STUDENT_PROFILE = {
  photo: '',
  fullName: '',
  githubUsername: '',
  college: '',
  department: '',
  yearOfStudy: '',
  bio: '',
  location: '',
};
const STUDY_YEARS = [
  '1st year',
  '2nd year',
  '3rd year',
  '4th year',
  '5th year',
  'Graduate student',
  'Other',
];

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function formatDate(value) {
  if (!value) return 'Recently opened';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
    .format(new Date(value));
}

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [languages, setLanguages] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.languages, []);
    return Array.isArray(saved) ? saved.filter((value) => LANGUAGES.includes(value)) : [];
  });
  const [savedIssues, setSavedIssues] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.saved, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [issues, setIssues] = useState([]);
  const [repositories, setRepositories] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [label, setLabel] = useState('all');
  const [sort, setSort] = useState('created');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [retryVersion, setRetryVersion] = useState(0);

  const loadIssues = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({
      q: query,
      label,
      sort,
      order,
      page: String(page),
      per_page: '12',
      languages: languages.join(','),
    });
    try {
      const response = await fetch(`/api/issues?${params}`, { signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load open issues.');
      setIssues(Array.isArray(data.items) ? data.items : []);
      setRepositories(Array.isArray(data.repositories) ? data.repositories : []);
      setTotalCount(Number.isFinite(data.totalCount) ? data.totalCount : 0);
      setHasMore(data.hasMore === true);
    } catch (requestError) {
      if (requestError.name !== 'AbortError') {
        setError(requestError.message || 'Could not load open issues.');
        setIssues([]);
        setRepositories([]);
        setTotalCount(0);
        setHasMore(false);
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [label, languages, order, page, query, retryVersion, sort]);

  useEffect(() => {
    const controller = new AbortController();
    loadIssues(controller.signal);
    return () => controller.abort();
  }, [loadIssues]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.languages, JSON.stringify(languages));
  }, [languages]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIssues));
  }, [savedIssues]);

  const savedIds = useMemo(() => new Set(savedIssues.map((issue) => issue.id)), [savedIssues]);
  const visibleSaved = activePage === 'contributions';

  function navigate(pageId) {
    setActivePage(pageId);
    setMobileNavOpen(false);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setQuery(queryInput.trim());
    setActivePage('explore');
  }

  function applyLanguages(nextLanguages) {
    setLanguages(nextLanguages);
    setPage(1);
  }

  function clearLanguages() {
    applyLanguages([]);
  }

  function toggleSaved(issue) {
    setSavedIssues((current) => current.some((saved) => saved.id === issue.id)
      ? current.filter((saved) => saved.id !== issue.id)
      : [issue, ...current]);
  }

  function retryIssues() {
    setRetryVersion((version) => version + 1);
  }

  return (
    <div className="app-shell min-h-screen flex">
      {mobileNavOpen && (
        <button
          aria-label="Close navigation"
          className="mobile-backdrop"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Code2 size={20} strokeWidth={2.5} /></div>
          <div>
            <div className="brand-name">OpenSource<span>Starter</span></div>
            <div className="brand-caption">YOUR FIRST CONTRIBUTION</div>
          </div>
          <button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileNavOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label: itemLabel, icon: Icon }) => (
            <button
              key={id}
              className={`nav-link ${activePage === id ? 'nav-link-active' : ''}`}
              onClick={() => navigate(id)}
              aria-current={activePage === id ? 'page' : undefined}
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{itemLabel}</span>
              {id === 'contributions' && savedIssues.length > 0 && (
                <span className="nav-count">{savedIssues.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><Sparkles size={16} /></div>
            <div>
              <strong>Good things start small.</strong>
              <p>Your first pull request is closer than you think.</p>
            </div>
          </div>
          <div className="sidebar-footer">
            <span className="github-dot"><Github size={14} /></span>
            <span>Powered by GitHub</span>
            <span className="api-status"><span /> API</span>
          </div>
        </div>
      </aside>

      <main className="main-column min-w-0 flex-1">
        <header className="topbar">
          <button className="icon-button menu-button" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}>
            <Menu size={19} />
          </button>
          <div className="breadcrumb">
            <span>Workspace</span><span className="crumb-slash">/</span>
            <strong>{NAV_ITEMS.find((item) => item.id === activePage)?.label}</strong>
          </div>
          <div className="topbar-actions">
            <button className="language-trigger" onClick={() => setShowLanguagePicker(true)}>
              <Code2 size={15} />
              <span>{languages.length ? `${languages.length} languages` : 'Choose languages'}</span>
              <ChevronDown size={14} />
            </button>
            <span className="topbar-divider" />
            <button className="avatar-button" onClick={() => navigate('profile')} aria-label="Open profile">S</button>
          </div>
        </header>

        <div className="content-area">
          {activePage === 'dashboard' && (
            <Dashboard
              issues={issues}
              loading={loading}
              error={error}
              onRetry={retryIssues}
              savedIds={savedIds}
              onToggleSaved={toggleSaved}
              onExplore={() => navigate('explore')}
              onSearch={submitSearch}
              queryInput={queryInput}
              setQueryInput={setQueryInput}
              languages={languages}
              totalCount={totalCount}
              hasMore={hasMore}
            />
          )}
          {activePage === 'explore' && (
            <Explore
              issues={issues}
              repositories={repositories}
              loading={loading}
              error={error}
              totalCount={totalCount}
              hasMore={hasMore}
              page={page}
              setPage={setPage}
              label={label}
              setLabel={(value) => { setLabel(value); setPage(1); }}
              sort={sort}
              setSort={(value) => { setSort(value); setPage(1); }}
              order={order}
              setOrder={(value) => { setOrder(value); setPage(1); }}
              savedIds={savedIds}
              onToggleSaved={toggleSaved}
              onRetry={retryIssues}
              queryInput={queryInput}
              setQueryInput={setQueryInput}
              onSearch={submitSearch}
              languages={languages}
              onChooseLanguages={() => setShowLanguagePicker(true)}
              onClearLanguages={clearLanguages}
            />
          )}
          {activePage === 'contributions' && (
            <SavedIssues
              issues={visibleSaved ? savedIssues : []}
              onToggleSaved={toggleSaved}
              onExplore={() => navigate('explore')}
            />
          )}
          {activePage === 'project-guide' && <GuidePage kind="project" />}
          {activePage === 'contribution-guide' && <GuidePage kind="contribution" />}
          {activePage === 'profile' && (
            <Profile languages={languages} savedCount={savedIssues.length} onChooseLanguages={() => setShowLanguagePicker(true)} />
          )}
        </div>
      </main>

      {showLanguagePicker && (
        <LanguageDialog
          selected={languages}
          onApply={applyLanguages}
          onClose={() => setShowLanguagePicker(false)}
        />
      )}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow"><span className="eyebrow-line" />{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

function Dashboard({ issues, loading, error, onRetry, savedIds, onToggleSaved, onExplore, onSearch, queryInput, setQueryInput, languages, totalCount, hasMore }) {
  return (
    <div className="page-wrap">
      <PageHeading
        eyebrow="YOUR OPEN-SOURCE JOURNEY"
        title={<>Make your first<br className="desktop-break" /> contribution count<span className="title-period">.</span></>}
        description="A friendly place to find a project, pick an issue, and get started."
      >
        <div className="live-pill"><span /> LIVE FROM GITHUB</div>
      </PageHeading>

      <section className="hero-panel">
        <div className="hero-copy">
          <div className="hero-kicker"><Sparkles size={14} /> YOUR NEXT STEP STARTS HERE</div>
          <h2>Find an issue.<br /><span>Make an impact.</span></h2>
          <p>Explore real, beginner-friendly issues from open-source projects and find one that fits your skills.</p>
          <form className="hero-search" onSubmit={onSearch}>
            <Search size={17} />
            <input value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Search issues or repositories" aria-label="Search issues or repositories" />
            <button type="submit">Search <ArrowRight size={15} /></button>
          </form>
          <div className="hero-meta"><ShieldCheck size={14} /> Open issues from the GitHub REST API <span className="meta-separator">·</span> No account required</div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="art-glow" />
          <div className="art-code-card">
            <div className="code-card-top"><span /><span /><span /><i>first-contribution.md</i></div>
            <div className="code-lines">
              <div><b>01</b><span className="code-purple">const</span> firstPR <span className="code-muted">=</span> <span className="code-blue">"yours"</span></div>
              <div><b>02</b><span className="code-purple">if</span> (ready) {'{'}</div>
              <div><b>03</b>&nbsp;&nbsp;openIssue<span className="code-muted">();</span></div>
              <div><b>04</b>&nbsp;&nbsp;make<span className="code-muted">.impact();</span></div>
              <div><b>05</b>{'}'}</div>
              <div><b>06</b><span className="code-cursor" /></div>
            </div>
          </div>
          <div className="art-badge"><div className="badge-check"><Check size={14} /></div><div><strong>First PR energy</strong><small>you're ready for this</small></div></div>
          <div className="art-star star-one">✳</div><div className="art-star star-two">✦</div>
        </div>
      </section>

      <div className="section-title-row">
        <div><div className="section-kicker">A GOOD PLACE TO BEGIN</div><h2>Open issues for you</h2></div>
        <button className="text-button" onClick={onExplore}>Explore all issues <ArrowRight size={15} /></button>
      </div>
      <div className="dashboard-context">
        <span className="context-icon"><Compass size={15} /></span>
        {languages.length
          ? <>Finding projects using <strong>{languages.slice(0, 3).join(', ')}{languages.length > 3 ? ` +${languages.length - 3}` : ''}</strong></>
          : <>Showing beginner-friendly issues from across open source</>}
        <span className="context-count">{totalCount.toLocaleString()}{hasMore ? '+' : ''} English matches</span>
      </div>
      <IssueGrid issues={issues.slice(0, 3)} loading={loading} error={error} onRetry={onRetry} savedIds={savedIds} onToggleSaved={onToggleSaved} />
      <div className="dashboard-footer-note"><Heart size={13} /> Built for the curious, the new, and everyone learning in public.</div>
    </div>
  );
}

function Explore({ issues, repositories, loading, error, totalCount, hasMore, page, setPage, label, setLabel, sort, setSort, order, setOrder, savedIds, onToggleSaved, onRetry, queryInput, setQueryInput, onSearch, languages, onChooseLanguages, onClearLanguages }) {
  const [activeTab, setActiveTab] = useState('issues');
  const accessibleCount = Math.min(totalCount, 1000);
  const totalPages = Math.max(page, Math.ceil(accessibleCount / 12), hasMore ? page + 1 : 1);
  const rangeStart = issues.length ? (page - 1) * 12 + 1 : 0;
  const rangeEnd = Math.min(page * 12, accessibleCount);
  return (
    <div className="page-wrap">
      <PageHeading
        eyebrow="THE OPEN-SOURCE WORLD, OPEN TO YOU"
        title="Explore"
        description="Discover real beginner-friendly issues and the open-source projects behind them."
      >
        <span className="result-count">{totalCount.toLocaleString()}{hasMore ? '+' : ''} <span>English issues found</span></span>
      </PageHeading>
      <div className="explore-tabs" role="tablist" aria-label="Explore results">
        <button
          className={`explore-tab ${activeTab === 'issues' ? 'explore-tab-active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'issues'}
          onClick={() => setActiveTab('issues')}
        >
          <Compass size={15} /> Explore Issues
          <span>{totalCount.toLocaleString()}{hasMore ? '+' : ''}</span>
        </button>
        <button
          className={`explore-tab ${activeTab === 'repositories' ? 'explore-tab-active' : ''}`}
          role="tab"
          aria-selected={activeTab === 'repositories'}
          onClick={() => setActiveTab('repositories')}
        >
          <Github size={15} /> Explore Repositories
          <span>{repositories.length}</span>
        </button>
      </div>
      <form className="explore-search" onSubmit={onSearch}>
        <Search size={18} />
        <input value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Search by issue, repository, or topic..." aria-label="Search GitHub issues" />
        <button className="primary-button" type="submit">Search issues</button>
      </form>
      <div className="filter-toolbar">
        <div className="filter-label"><Filter size={15} /><span>FILTERS</span></div>
        <label className="select-wrap">
          <span className="sr-only">Issue label</span>
          <select value={label} onChange={(event) => setLabel(event.target.value)}>
            <option value="all">Good first issue + Help wanted</option>
            <option value="good first issue">Good first issue</option>
            <option value="help wanted">Help wanted</option>
          </select><ChevronDown size={14} />
        </label>
        <button className="filter-chip" onClick={onChooseLanguages}><Code2 size={14} />{languages.length ? `${languages.length} languages` : 'Any language'}<ChevronDown size={13} /></button>
        <div className="filter-spacer" />
        <label className="select-wrap sort-select">
          <span className="sr-only">Sort results</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="created">Newest</option>
            <option value="updated">Recently updated</option>
            <option value="comments">Most discussed</option>
          </select><ChevronDown size={14} />
        </label>
        <button className="icon-button sort-direction" title={order === 'desc' ? 'Descending order' : 'Ascending order'} onClick={() => setOrder(order === 'desc' ? 'asc' : 'desc')}><ArrowDownUp size={15} /></button>
      </div>
      <div className="results-caption">
        <span>
          {loading
            ? 'Checking GitHub…'
            : activeTab === 'issues'
              ? <>Showing <strong>{rangeStart}–{rangeEnd}</strong> of <strong>{totalCount.toLocaleString()}{hasMore ? '+' : ''}</strong> English issues found{totalCount >= 1000 && <span className="search-cap-note"> (first 1,000 available from GitHub Search)</span>}</>
              : <>Showing <strong>{repositories.length}</strong> repositories represented in the current issue page</>}
        </span>
        <span className="api-source"><span /> GitHub REST API</span>
      </div>
      {activeTab === 'issues' ? (
        <IssueGrid
          issues={issues}
          loading={loading}
          error={error}
          onRetry={onRetry}
          savedIds={savedIds}
          onToggleSaved={onToggleSaved}
        />
      ) : (
        <RepositoryGrid
          repositories={repositories}
          loading={loading}
          error={error}
          onRetry={onRetry}
        />
      )}
      {!loading && !error && (totalCount > 0 || hasMore) && (
        <Pagination page={page} totalPages={totalPages} setPage={setPage} capped={totalCount >= 1000} hasMore={hasMore} />
      )}
      {!loading && !error && (activeTab === 'issues' ? totalCount === 0 : repositories.length === 0) && (
        <div className="empty-state">
          <div className="empty-icon"><Search size={22} /></div>
          <h3>No matching {activeTab === 'issues' ? 'issues' : 'repositories'} found</h3>
          <p>Try a different search, label, or programming language.</p>
          {languages.length > 0 && (
            <button className="secondary-button retry-button" onClick={onClearLanguages}>
              Clear language filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function IssueGrid({ issues, loading, error, onRetry, savedIds, onToggleSaved }) {
  if (loading) {
    return <div className="loading-state"><LoaderCircle size={25} className="spin" /><span>Finding real issues on GitHub…</span><small>This can take a moment while repository details load.</small></div>;
  }
  if (error) {
    return (
      <div className="error-state">
        <div className="empty-icon error-icon"><CircleHelp size={21} /></div>
        <h3>Couldn’t load GitHub issues</h3>
        <p>{error}</p>
        <small>GitHub errors and empty search results are handled separately.</small>
        <button className="secondary-button retry-button" onClick={onRetry}><RefreshCw size={14} /> Retry</button>
      </div>
    );
  }
  return (
    <>
      {issues.length > 0 && (
        <div className="issue-grid">
          {issues.map((issue) => (
            <IssueCard key={issue.id} issue={issue} saved={savedIds.has(issue.id)} onToggleSaved={onToggleSaved} />
          ))}
        </div>
      )}
    </>
  );
}

function RepositoryGrid({ repositories, loading, error, onRetry }) {
  if (loading) {
    return <div className="loading-state"><LoaderCircle size={25} className="spin" /><span>Finding real repositories on GitHub…</span><small>Repository details are loaded from GitHub.</small></div>;
  }
  if (error) {
    return (
      <div className="error-state">
        <div className="empty-icon error-icon"><CircleHelp size={21} /></div>
        <h3>Couldn’t load GitHub repositories</h3>
        <p>{error}</p>
        <small>Check your connection or retry the live GitHub request.</small>
        <button className="secondary-button retry-button" onClick={onRetry}><RefreshCw size={14} /> Retry</button>
      </div>
    );
  }
  return (
    <>
      {repositories.length > 0 && (
        <div className="repository-grid">
          {repositories.map((repository) => (
            <RepositoryCard key={repository.fullName} repository={repository} />
          ))}
        </div>
      )}
    </>
  );
}

function RepositoryCard({ repository }) {
  const repositoryPath = repository.fullName
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  const contributingQuery = encodeURIComponent(
    'is:issue is:open label:"good first issue","help wanted"',
  );
  const contributingUrl = `https://github.com/${repositoryPath}/issues?q=${contributingQuery}`;
  return (
    <article className="repository-card">
      <div className="repository-card-heading">
        <span className="repository-icon"><Github size={17} /></span>
        <div className="repository-name">
          <a href={repository.htmlUrl} target="_blank" rel="noopener noreferrer">{repository.fullName}<ExternalLink size={12} /></a>
          <span>{repository.language || (repository.languageUnavailable ? 'Language details unavailable' : 'Language not listed')}</span>
        </div>
      </div>
      <p className="repository-description">
        {repository.description || (repository.detailsUnavailable
          ? 'Repository details are temporarily unavailable.'
          : 'No English repository description is available.')}
      </p>
      <div className="repository-stats">
        <span><Star size={14} /> {formatRepositoryCount(repository.stars, repository.detailsUnavailable)} <small>stars</small></span>
        <span><GitFork size={14} /> {formatRepositoryCount(repository.forks, repository.detailsUnavailable)} <small>forks</small></span>
        <span className="repository-issue-stat"><CircleHelp size={14} /> {repository.matchedIssueCount} <small>beginner {repository.matchedIssueCount === 1 ? 'issue' : 'issues'} in results</small></span>
      </div>
      <div className="repository-issues">
        <div className="repository-issues-title">Beginner-friendly issues found</div>
        {repository.issues.slice(0, 3).map((issue) => (
          <a
            className="repository-issue-link"
            href={issue.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            key={issue.id}
          >
            <span>{issue.title}</span><small>{formatDate(issue.createdAt)}</small>
          </a>
        ))}
      </div>
      <div className="repository-actions">
        <a className="secondary-button" href={repository.htmlUrl} target="_blank" rel="noopener noreferrer">
          View Repository <ExternalLink size={13} />
        </a>
        <a className="primary-button" href={contributingUrl} target="_blank" rel="noopener noreferrer">
          Start Contributing <ArrowRight size={14} />
        </a>
      </div>
    </article>
  );
}

function formatRepositoryCount(value, detailsUnavailable = false) {
  if (!Number.isFinite(value)) return detailsUnavailable ? 'Unavailable' : '—';
  return new Intl.NumberFormat(undefined, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

function IssueCard({ issue, saved, onToggleSaved }) {
  const labelStyle = (color) => ({
    '--label-color': `#${/^[\da-f]{6}$/i.test(color ?? '') ? color : '8b949e'}`,
  });
  return (
    <article className="issue-card">
      <div className="issue-card-top">
        <span className="issue-status"><span /> OPEN ISSUE</span>
        <button
          className={`save-button ${saved ? 'saved' : ''}`}
          onClick={() => onToggleSaved(issue)}
          aria-label={saved ? 'Remove saved issue' : 'Save issue'}
          title={saved ? 'Remove saved issue' : 'Save issue'}
        >
          {saved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />}
        </button>
      </div>
      <a className="issue-title" href={issue.htmlUrl} target="_blank" rel="noreferrer">{issue.title}<ExternalLink size={13} /></a>
      <div className="repo-name"><Github size={13} /><span>{issue.repository}</span><span className="issue-number">#{issue.number}</span></div>
      <p className="issue-description">{issue.body || 'This issue does not include a description. Open it on GitHub to see the full discussion.'}</p>
      <div className="issue-labels">
        {issue.labels.slice(0, 3).map((tag) => (
          <span className="issue-label" style={labelStyle(tag.color)} key={`${issue.id}-${tag.name}`}><i />{tag.name}</span>
        ))}
        {issue.labels.length > 3 && <span className="more-labels">+{issue.labels.length - 3}</span>}
      </div>
      <div className="issue-card-bottom">
        <span className={`language-dot ${issue.language ? 'has-language' : ''}`} />
        <span className="language-name">{issue.language || (issue.languageUnavailable ? 'Language unavailable' : 'Language not listed')}</span>
        <span className="issue-card-date">{formatDate(issue.createdAt)}</span>
        <span className="comment-count"><span>◌</span> {issue.comments}</span>
      </div>
      <div className="issue-card-actions">
        <a className="issue-card-action" href={issue.htmlUrl} target="_blank" rel="noopener noreferrer">
          View Issue <ExternalLink size={12} />
        </a>
        <button className="issue-card-action" onClick={() => onToggleSaved(issue)}>
          {saved ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
          {saved ? 'Saved' : 'Save Issue'}
        </button>
      </div>
    </article>
  );
}

function Pagination({ page, totalPages, setPage, capped, hasMore }) {
  return (
    <div className="pagination">
      <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong>{capped && <span className="search-cap-note"> · GitHub Search limit</span>}</span>
      <div className="pagination-actions">
        <button className="pagination-button" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} /> Previous</button>
        <button className="pagination-button" disabled={page >= totalPages && !hasMore} onClick={() => setPage(page + 1)}>Next <ChevronRight size={16} /></button>
      </div>
    </div>
  );
}

function SavedIssues({ issues, onToggleSaved, onExplore }) {
  return (
    <div className="page-wrap">
      <PageHeading eyebrow="YOUR PERSONAL SHORTLIST" title="My contributions" description="Keep the issues you want to explore close by. Saved issues stay on this device." />
      <div className="saved-summary"><BookmarkCheck size={17} /><span><strong>{issues.length}</strong> saved {issues.length === 1 ? 'issue' : 'issues'}</span><span className="local-only"><ShieldCheck size={13} /> Stored locally</span></div>
      {issues.length
        ? <IssueGrid issues={issues} loading={false} error="" savedIds={new Set(issues.map((issue) => issue.id))} onToggleSaved={onToggleSaved} />
        : <div className="empty-state"><div className="empty-icon"><Bookmark size={22} /></div><h3>Your shortlist is ready</h3><p>Save an issue from Explore and it will appear here for later.</p><button className="primary-button" onClick={onExplore}>Explore issues <ArrowRight size={15} /></button></div>}
    </div>
  );
}

function GuidePage({ kind }) {
  const isProject = kind === 'project';
  const steps = isProject
    ? [
      ['Find a project you care about', 'Look for software you already use, a topic you enjoy, or a community that welcomes new contributors.'],
      ['Check the project’s home', 'Read its README, contribution notes, recent activity, and code of conduct before diving in.'],
      ['Pick a small, clear issue', 'Start with a focused task labelled “good first issue” or “help wanted.” Ask questions if anything is unclear.'],
    ]
    : [
      ['Read the contribution guide', 'Projects often have their own setup steps, branch naming rules, and preferred ways to submit a change.'],
      ['Start a conversation', 'Leave a thoughtful comment on the issue so maintainers know what you plan to work on.'],
      ['Make a focused change', 'Follow the project’s setup instructions, run its checks, and keep your pull request easy to review.'],
      ['Learn from feedback', 'Reviews are part of collaborating. Ask questions, make requested updates, and celebrate the progress.'],
    ];
  return (
    <div className="page-wrap">
      <PageHeading eyebrow={isProject ? 'A MAP FOR THE OPEN WEB' : 'A FRIENDLY FIRST STEP'} title={isProject ? 'Project guide' : 'Contribution guide'} description={isProject ? 'A few signposts to help you find a healthy, welcoming open-source project.' : 'Contributing is a conversation. Here’s a simple path from issue to pull request.'} />
      <div className="guide-layout">
        <section className="guide-card">
          <div className="guide-card-heading"><span className="guide-symbol"><Lightbulb size={18} /></span><div><h2>{isProject ? 'Find your people and your project' : 'From curious to contributor'}</h2><p>No perfect starting point needed. Just one small step.</p></div></div>
          <div className="guide-steps">
            {steps.map(([title, detail], index) => (
              <div className="guide-step" key={title}><span className="step-number">{String(index + 1).padStart(2, '0')}</span><div><h3>{title}</h3><p>{detail}</p></div></div>
            ))}
          </div>
        </section>
        <aside className="guide-aside">
          <div className="guide-note"><div className="tip-icon"><Heart size={16} /></div><h3>One thing to remember</h3><p>Open source is people working together. Be patient with yourself and kind to maintainers.</p></div>
          <a className="guide-link" href="https://docs.github.com/en/get-started/exploring-projects-on-github/contributing-to-a-project" target="_blank" rel="noreferrer">GitHub’s contributing guide <ExternalLink size={14} /></a>
        </aside>
      </div>
    </div>
  );
}

function Profile({ languages, savedCount, onChooseLanguages }) {
  const [profile, setProfile] = useState(() => {
    const stored = readStorage(STUDENT_PROFILE_KEY, {});
    return Object.fromEntries(
      Object.keys(EMPTY_STUDENT_PROFILE).map((field) => [
        field,
        typeof stored?.[field] === 'string' ? stored[field] : '',
      ]),
    );
  });
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const photoInput = useRef(null);
  const noticeTimer = useRef(null);

  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);

  function showNotice(message, tone = 'success') {
    window.clearTimeout(noticeTimer.current);
    setNotice({ message, tone });
    noticeTimer.current = window.setTimeout(() => setNotice(null), 4200);
  }

  function updateDraft(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function startEditing() {
    setDraft(profile);
    setErrors({});
    setEditing(true);
  }

  function cancelEditing() {
    setDraft(profile);
    setErrors({});
    setEditing(false);
    setPhotoLoading(false);
    if (photoInput.current) photoInput.current.value = '';
  }

  function selectPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      showNotice('Choose a JPG, PNG, or WebP image.', 'error');
      return;
    }
    if (file.size > 1024 * 1024) {
      showNotice('Profile photos must be 1 MB or smaller.', 'error');
      return;
    }

    setPhotoLoading(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setPhotoLoading(false);
        showNotice('The selected photo could not be previewed.', 'error');
        return;
      }
      updateDraft('photo', reader.result);
      setPhotoLoading(false);
    };
    reader.onerror = () => {
      setPhotoLoading(false);
      showNotice('The selected photo could not be read.', 'error');
    };
    reader.readAsDataURL(file);
  }

  function saveProfile(event) {
    event.preventDefault();
    const normalized = {
      ...draft,
      fullName: draft.fullName.trim(),
      githubUsername: draft.githubUsername.trim(),
      college: draft.college.trim(),
      department: draft.department.trim(),
      bio: draft.bio.trim(),
      location: draft.location.trim(),
    };
    const nextErrors = {};
    if (!normalized.fullName) nextErrors.fullName = 'Enter your full name.';
    else if (normalized.fullName.length > 80) nextErrors.fullName = 'Use 80 characters or fewer.';
    if (!normalized.githubUsername) nextErrors.githubUsername = 'Enter your GitHub username.';
    else if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(normalized.githubUsername)) {
      nextErrors.githubUsername = 'Use a valid GitHub username (up to 39 letters, numbers, or hyphens).';
    }
    if (normalized.college.length > 100) nextErrors.college = 'Use 100 characters or fewer.';
    if (normalized.department.length > 100) nextErrors.department = 'Use 100 characters or fewer.';
    if (normalized.bio.length > 180) nextErrors.bio = 'Keep your bio to 180 characters or fewer.';
    if (normalized.location.length > 80) nextErrors.location = 'Use 80 characters or fewer.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showNotice('Please check the highlighted profile details.', 'error');
      return;
    }
    if (photoLoading) {
      showNotice('Wait for your photo preview to finish before saving.', 'error');
      return;
    }

    try {
      localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(normalized));
    } catch (storageError) {
      const message = storageError.name === 'QuotaExceededError'
        ? 'Browser storage is full. Remove the photo or clear some saved data and try again.'
        : 'Your profile could not be saved in this browser.';
      showNotice(message, 'error');
      return;
    }
    setProfile(normalized);
    setDraft(normalized);
    setEditing(false);
    setErrors({});
    showNotice('Your student profile has been saved.');
  }

  function viewGithubProfile() {
    if (!profile.githubUsername) {
      showNotice('Add and save your GitHub username to view your profile.', 'error');
      return;
    }
    const opened = window.open(
      `https://github.com/${encodeURIComponent(profile.githubUsername)}`,
      '_blank',
    );
    if (!opened) {
      showNotice('Allow pop-ups to open your GitHub profile.', 'error');
      return;
    }
    opened.opener = null;
  }

  const details = [
    { field: 'college', label: 'College name', icon: Building2 },
    { field: 'department', label: 'Department', icon: GraduationCap },
    { field: 'yearOfStudy', label: 'Year of study', icon: Layers3 },
    { field: 'location', label: 'Location', icon: MapPin },
  ];
  const visiblePhoto = editing ? draft.photo : profile.photo;
  const visibleName = editing ? draft.fullName : profile.fullName;

  return (
    <>
      <div className="page-wrap">
        <PageHeading
          eyebrow="YOUR SPACE, YOUR PACE"
          title="Profile"
          description="Add a few details so your open-source journey feels like yours. Your profile stays on this device."
        />
        <section className="profile-card student-profile-card">
          <div className="student-profile-heading">
            <div className="student-profile-identity">
              <div className="student-photo-wrap">
                {visiblePhoto ? (
                  <img className="student-photo" src={visiblePhoto} alt={`${visibleName || 'Student'} profile`} />
                ) : (
                  <div className="student-photo-placeholder"><UserRound size={30} /></div>
                )}
                {editing && (
                  <>
                    <input
                      ref={photoInput}
                      className="profile-photo-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={selectPhoto}
                      aria-label="Upload profile photo"
                    />
                    <button
                      className="photo-edit-button"
                      type="button"
                      onClick={() => photoInput.current?.click()}
                      disabled={photoLoading}
                      aria-label="Choose profile photo"
                      title="Choose profile photo"
                    >
                      {photoLoading ? <LoaderCircle size={15} className="spin" /> : <Camera size={15} />}
                    </button>
                  </>
                )}
              </div>
              <div className="student-profile-title">
                <span className="student-eyebrow"><span /> STUDENT PROFILE</span>
                <h2>{profile.fullName || 'Your profile, your story'}</h2>
                <p>{profile.githubUsername ? `@${profile.githubUsername}` : 'Add your details to get started'}</p>
              </div>
            </div>
            {!editing ? (
              <div className="profile-action-row">
                <button className="secondary-button" type="button" onClick={viewGithubProfile}>
                  <Github size={14} /> View GitHub Profile <ExternalLink size={13} />
                </button>
                <button className="primary-button profile-edit-button" type="button" onClick={startEditing}>
                  <Pencil size={14} /> Edit Profile
                </button>
              </div>
            ) : (
              <div className="profile-action-row">
                <button className="secondary-button" type="button" onClick={cancelEditing}>
                  <X size={14} /> Cancel
                </button>
                <button className="primary-button profile-edit-button" type="submit" form="student-profile-form" disabled={photoLoading}>
                  <Save size={14} /> Save Changes
                </button>
              </div>
            )}
          </div>

          {editing ? (
            <form id="student-profile-form" className="student-profile-form" onSubmit={saveProfile} noValidate>
              <div className="profile-section-title"><span>PERSONAL DETAILS</span><small><i /> Saved only on this device</small></div>
              <div className="profile-fields-grid">
                <ProfileField
                  id="student-full-name"
                  label="Full name"
                  icon={UserRound}
                  required
                  value={draft.fullName}
                  error={errors.fullName}
                  maxLength={80}
                  onChange={(value) => updateDraft('fullName', value)}
                  placeholder="e.g. Alex Morgan"
                />
                <ProfileField
                  id="student-github"
                  label="GitHub username"
                  icon={AtSign}
                  required
                  value={draft.githubUsername}
                  error={errors.githubUsername}
                  maxLength={39}
                  onChange={(value) => updateDraft('githubUsername', value.replace(/^@/, ''))}
                  placeholder="e.g. alexmorgan"
                  autoCapitalize="none"
                />
                <ProfileField
                  id="student-college"
                  label="College name"
                  icon={Building2}
                  value={draft.college}
                  error={errors.college}
                  maxLength={100}
                  onChange={(value) => updateDraft('college', value)}
                  placeholder="Your college or university"
                />
                <ProfileField
                  id="student-department"
                  label="Department"
                  icon={GraduationCap}
                  value={draft.department}
                  error={errors.department}
                  maxLength={100}
                  onChange={(value) => updateDraft('department', value)}
                  placeholder="e.g. Computer Science"
                />
                <label className="profile-field" htmlFor="student-year">
                  <span className="profile-field-label"><Layers3 size={14} /> Year of study</span>
                  <span className="profile-select-wrap">
                    <select id="student-year" value={draft.yearOfStudy} onChange={(event) => updateDraft('yearOfStudy', event.target.value)}>
                      <option value="">Select your year</option>
                      {STUDY_YEARS.map((year) => <option value={year} key={year}>{year}</option>)}
                    </select>
                    <ChevronDown size={14} />
                  </span>
                </label>
                <ProfileField
                  id="student-location"
                  label="Location"
                  icon={MapPin}
                  value={draft.location}
                  error={errors.location}
                  maxLength={80}
                  onChange={(value) => updateDraft('location', value)}
                  placeholder="e.g. Bengaluru, India"
                />
                <label className="profile-field profile-field-full" htmlFor="student-bio">
                  <span className="profile-field-label"><span><Pencil size={14} /> Short bio</span><small>{draft.bio.length}/180</small></span>
                  <textarea
                    id="student-bio"
                    value={draft.bio}
                    maxLength={180}
                    rows={3}
                    placeholder="A little about what you’re learning or building..."
                    aria-invalid={Boolean(errors.bio)}
                    aria-describedby={errors.bio ? 'student-bio-error' : undefined}
                    onChange={(event) => updateDraft('bio', event.target.value)}
                  />
                  {errors.bio && <span className="profile-field-error" id="student-bio-error">{errors.bio}</span>}
                </label>
              </div>
              <div className="profile-form-note"><ShieldCheck size={14} /> Your profile details and photo are saved locally in this browser, not sent to a server.</div>
            </form>
          ) : (
            <>
              <div className="profile-details-section">
                <div className="profile-section-title"><span>ABOUT YOU</span><small><i /> Private to this browser</small></div>
                {profile.bio ? <p className="student-bio">{profile.bio}</p> : <p className="student-bio student-empty-value">Add a short bio to tell the community a little about you.</p>}
                <div className="student-details-grid">
                  {details.map(({ field, label, icon: Icon }) => (
                    <div className="student-detail" key={field}>
                      <span className="student-detail-icon"><Icon size={15} /></span>
                      <span><small>{label}</small><strong>{profile[field] || <em>Not added yet</em>}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="profile-saved-preferences">
                <div className="profile-preferences">
                  <div><h3>Programming languages</h3><p>Preferences help tailor the issues you discover.</p></div>
                  <button className="secondary-button" onClick={onChooseLanguages}>Edit preferences <ArrowRight size={14} /></button>
                </div>
                <div className="language-chip-list">{languages.length ? languages.map((language) => <span className="language-chip" key={language}>{language}</span>) : <span className="muted-text">No preferred languages yet</span>}</div>
                <div className="profile-stats-footer">
                  <span><BookmarkCheck size={14} /> {savedCount} saved {savedCount === 1 ? 'issue' : 'issues'}</span>
                  <span><ShieldCheck size={14} /> Details stay on this device</span>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
      {notice && (
        <div className={`profile-toast ${notice.tone === 'error' ? 'profile-toast-error' : ''}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          {notice.tone === 'error' ? <CircleAlert size={17} /> : <CircleCheck size={17} />}
          <span>{notice.message}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><X size={14} /></button>
        </div>
      )}
    </>
  );
}

function ProfileField({
  id,
  label,
  icon: Icon,
  value,
  error,
  onChange,
  placeholder,
  maxLength,
  required = false,
  autoCapitalize,
}) {
  const errorId = `${id}-error`;
  return (
    <label className="profile-field" htmlFor={id}>
      <span className="profile-field-label">
        <span><Icon size={14} /> {label}{required && <i aria-hidden="true"> *</i>}</span>
      </span>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoCapitalize={autoCapitalize}
        autoComplete={id === 'student-full-name' ? 'name' : 'off'}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <span className="profile-field-error" id={errorId}>{error}</span>}
    </label>
  );
}

function LanguageDialog({ selected, onApply, onClose }) {
  const [draft, setDraft] = useState(selected);

  function toggleLanguage(language) {
    setDraft((current) => current.includes(language)
      ? current.filter((entry) => entry !== language)
      : [...current, language]);
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="language-modal" role="dialog" aria-modal="true" aria-labelledby="language-title">
        <div className="modal-heading"><div><span className="eyebrow">PERSONALIZE YOUR DISCOVERY</span><h2 id="language-title">What do you like to code in?</h2><p>Pick one or more languages. We’ll use them to find matching repositories.</p></div><button className="icon-button" aria-label="Close language picker" onClick={onClose}><X size={18} /></button></div>
        <div className="language-options">
          {LANGUAGES.map((language) => {
            const checked = draft.includes(language);
            return (
              <button className={`language-option ${checked ? 'language-option-selected' : ''}`} key={language} onClick={() => toggleLanguage(language)} aria-pressed={checked}>
                <span className="language-option-icon"><Code2 size={15} /></span><span>{language}</span>{checked && <Check size={15} />}
              </button>
            );
          })}
        </div>
        <div className="modal-footer"><span>{draft.length ? `${draft.length} selected` : 'Choose any that interest you'}</span><button className="primary-button" onClick={() => { onApply(draft); onClose(); }}>Done <ArrowRight size={15} /></button></div>
      </section>
    </div>
  );
}

export default App;
