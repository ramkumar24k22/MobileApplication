# Changelog

All notable commit-by-commit progressions for this project are documented in this file (most recent first).

---

## [e73ce4b] - 2026-12-30 14:37:00 IST

- **Progression**: `032f2ee` --> `e73ce4b`
- **Old Commit Hash**: `032f2ee`
- **New Commit Hash**: `e73ce4b`
- **Timestamp (IST)**: `2026-12-30 14:37:00 IST`
- **Commit Message**: `docs(readme): add Frontend & Backend tech stack and architecture section`

### Progression Summary
- Added the Frontend & Backend Tech Stack and Architecture connection diagram to `README.md` and pushed to `origin/main`.
- Verified both `.gitkeep` placeholders (`assets/screenshots/.gitkeep` and `setup/keylogger/Windows/logs/.gitkeep`) remain tracked on `origin/main`.

### Keylogger Report
`setup/keylogger/Windows/logs/` contains 14 local session logs spanning `2026-12-25` to `2026-12-29` (`2026-12-25__17-25-22.log` through `2026-12-29__14-36-55.log`, largest `2026-12-25__18-00-49.log` at 2.9 KB and `2026-12-26__10-12-08.log` at 2.1 KB), while raw `.log` files remain untracked locally per `.gitignore` (`*.log` / `!**/.gitkeep`).

---

## [c88ead7] - 2026-12-28 21:41:00 IST

- **Progression**: `a56c8d7` --> `c88ead7`
- **Old Commit Hash**: `a56c8d7`
- **New Commit Hash**: `c88ead7`
- **Timestamp (IST)**: `2026-12-28 21:41:00 IST`
- **Commit Message**: `feat(release): remove login gate, update Flutter app and release APK v1.1.1`

### Progression Summary
- Removed the initial GitHub login gate in the **Flutter Android app** (`Source-Code/flutter_app/lib/main.dart`) so Home/Dashboard opens directly (optional GitHub Sign in remains in the Profile app bar).
- Set the **React web app** (`Source-Code/client/src/App.jsx`) to open directly on **Dashboard** without login.
- Added the upgraded **Dashboard**, editable **Student Profile** (`profile_page.dart` with Full Name, GitHub Username, Email, College, Degree/Department, Skills chips, Short Bio, GitHub URL, Edit/Save Changes), and **AI Help Assistant** chatbot (`ai_assistant_sheet.dart`) to the Flutter app.
- Bumped Flutter version to `1.1.1+3`, rebuilt the release APK (`50.1 MB` / `52,568,154` bytes), and updated `apk/FirstPR-1.1.1.apk` and `apk/FirstPR-1.0.0.apk`.
- Updated `App.test.jsx` (`16/16` client tests passed) and `widget_test.dart` (`6/6` Flutter tests passed, `flutter analyze` `0` issues).

---

## [0ad5341] - 2026-12-28 19:33:00 IST

- **Progression**: `e1ab5d9` --> `0ad5341`
- **Old Commit Hash**: `e1ab5d9`
- **New Commit Hash**: `0ad5341`
- **Timestamp (IST)**: `2026-12-28 19:33:00 IST`
- **Commit Message**: `feat(assistant): add responsive AI Help Assistant chatbot for GitHub and coding`

### Progression Summary
- Added `Source-Code/client/src/utils/assistantEngine.js` with built-in step-by-step explanations, personalized Git commands, copy-ready code examples, tips, and suggestion chips covering open source, GitHub workflows, and beginner coding topics.
- Added `Source-Code/client/src/components/AIHelpAssistant.jsx` floating launcher and responsive dark-blue/cyan/green chat drawer with `localStorage` message history (`oss_starter_ai_chat_v1`), typing indicator, snippet copy buttons, and Clear Chat option.
- Mounted `<AIHelpAssistant />` in `Source-Code/client/src/App.jsx` without modifying any existing pages or features.
- Added `Source-Code/client/src/test/assistantEngine.test.jsx` (`6/6` server tests and `16/16` client tests passing, production build succeeded).

---

## [7b9c410] - 2026-12-28 19:27:00 IST

- **Progression**: `0d4f576` --> `7b9c410`
- **Old Commit Hash**: `0d4f576`
- **New Commit Hash**: `7b9c410`
- **Timestamp (IST)**: `2026-12-28 19:27:00 IST`
- **Commit Message**: `feat(dashboard): add interactive SVG charts, learning ring, and activity timeline`

### Progression Summary
- Upgraded `Source-Code/client/src/pages/DashboardPage.jsx` only (zero changes to other pages):
  - Ambient cyan/green welcome hero banner with time-of-day greeting, avatar/initials badge, and 5 quick-action tiles.
  - 5 accent-top KPI cards (**Total Contributions**, **Completed Issues**, **Pull Requests**, **Saved Projects**, **Learning Progress**).
  - Interactive **Contribution Statistics** card with 3 chart tabs: **6M Activity** (SVG gradient bar chart with hover tooltips), **Workflow** (clickable progress bars), and **Labels** (SVG donut chart).
  - Circular SVG **Learning Progress** ring with Contribution Guide, PR Checklist, and Issue Guides breakdowns.
  - Vertical **Recent Activities** timeline and **Live GitHub Issue Radar** card.
- Verified `npm run test:server` (6/6), `npm run test:client` (12/12), and `npm run build` all pass.

---

## [52f4e95] - 2026-12-28 19:18:00 IST

- **Progression**: `ae993a0` --> `52f4e95`
- **Old Commit Hash**: `ae993a0`
- **New Commit Hash**: `52f4e95`
- **Timestamp (IST)**: `2026-12-28 19:18:00 IST`
- **Commit Message**: `feat(dashboard): modernize Dashboard with KPI cards, charts, quick actions, and activity feed`

### Progression Summary
- Updated `Source-Code/client/src/pages/DashboardPage.jsx` with a dark blue, cyan, and green theme and mobile-responsive layout:
  - Added personalized welcome banner with quick action buttons (`Project Guide`, `Contribution Guide`, `My Contributions`, `Edit Profile`, `Explore Issues`, `Refresh`).
  - Added 5 KPI stat cards: **Total Contributions**, **Completed Issues**, **Pull Requests**, **Saved Projects**, and **Learning Progress**.
  - Added **Contribution Statistics** workflow bar chart and live GitHub `good first issue` vs `help wanted` ratio bar.
  - Added **Recent Activities** feed backed by real saved issues and live GitHub pull requests.

---

## [e82adea] - 2026-12-28 19:03:00 IST

- **Progression**: `e37e8f2` --> `e82adea`
- **Old Commit Hash**: `e37e8f2`
- **New Commit Hash**: `e82adea`
- **Timestamp (IST)**: `2026-12-28 19:03:00 IST`
- **Commit Message**: `feat(profile): redesign Profile page with Edit/Save, skills, photo, and contribution stats`

### Progression Summary
- Redesigned `Source-Code/client/src/pages/ProfilePage.jsx` in the existing dark blue GitHub theme with mobile-friendly layout:
  - Added profile photo (upload image ≤ 1.5 MB, URL, or GitHub avatar), full name, GitHub username, email, college, bio, interactive skill chips, and clickable GitHub profile link.
  - Added working **Edit Profile**, **Save** / **Save Profile**, **Cancel**, and **Sync GitHub** buttons with `localStorage` persistence (`oss_starter_student_profile`).
  - Added live **Total Contributions** and **Completed Projects** stats cards backed by GitHub API + localStorage progress.
  - Preserved all existing preferences, JSON export, and Reset Data (updated `Source-Code/client/src/App.jsx` to clear `oss_starter_student_profile` on reset).
- Updated `Source-Code/client/src/test/App.test.jsx` (`6/6` server tests and `12/12` client tests passing, production build succeeded).

---

## [fd36701] - 2026-12-28 15:49:00 IST

- **Progression**: `c890fe4` --> `fd36701`
- **Old Commit Hash**: `c890fe4`
- **New Commit Hash**: `fd36701`
- **Timestamp (IST)**: `2026-12-28 15:49:00 IST`
- **Commit Message**: `chore(apk): update FirstPR-1.0.0.apk and .nojekyll`

### Progression Summary
- Committed and pushed the updated `apk/FirstPR-1.0.0.apk` (`83,733,472` bytes / ~`79.85 MB`) and `.nojekyll` to `origin/main` (`https://github.com/ramkumar24k22/MobileApplication.git`).

---

## [296245a] - 2026-12-28 15:40:00 IST

- **Progression**: `073d16a` --> `296245a`
- **Old Commit Hash**: `073d16a`
- **New Commit Hash**: `296245a`
- **Timestamp (IST)**: `2026-12-28 15:40:00 IST`
- **Commit Message**: `feat(pages): publish built FirstPR index.html and app-assets for GitHub Pages`

### Progression Summary
- Added `build.assetsDir` (`VITE_ASSETS_DIR`) support in `Source-Code/client/vite.config.js` so the GitHub Pages bundle outputs into `app-assets/` without conflicting with `assets/screenshots/`.
- Published `.nojekyll`, `index.html`, and `app-assets/` at the repository root so GitHub Pages ("Deploy from a branch: main") serves the live **FirstPR** React application directly instead of rendering `README.md`.

---

## [09b629d] - 2026-12-28 15:24:00 IST

- **Progression**: `6b9ff54` --> `09b629d`
- **Old Commit Hash**: `6b9ff54`
- **New Commit Hash**: `09b629d`
- **Timestamp (IST)**: `2026-12-28 15:24:00 IST`
- **Commit Message**: `feat(pages): deploy FirstPR React app to GitHub Pages with direct API fallback`

### Progression Summary
- Added `.github/workflows/deploy-pages.yml` to build `Source-Code/client` with `VITE_BASE_PATH=/MobileApplication/` and deploy `dist/` to GitHub Pages (`https://ramkumar24k22.github.io/MobileApplication/`).
- Updated `Source-Code/client/vite.config.js` to read `VITE_BASE_PATH` (defaulting to `/`).
- Added a static `github.io` fallback in `Source-Code/client/src/api/client.js` so GitHub Pages queries `https://api.github.com` directly while local dev/Express keeps using `/api/*`.
- Verified `npm run test:server` (6/6), `npm run test:client` (12/12), and `VITE_BASE_PATH=/MobileApplication/ npm run build` all pass.

---

## [d3472ed] - 2026-12-28 11:08:00 IST

- **Progression**: `975331e` --> `d3472ed`
- **Old Commit Hash**: `975331e`
- **New Commit Hash**: `d3472ed`
- **Timestamp (IST)**: `2026-12-28 11:08:00 IST`
- **Commit Message**: `feat(mobile): add FirstPR Flutter Android app, render.yaml, and release APK`
- **Remote**: `https://github.com/ramkumar24k22/MobileApplication.git` (`main`)

### Progression Summary
- Committed and pushed the **FirstPR Flutter Android client** (`Source-Code/flutter_app/`), Render Blueprint (`render.yaml`), updated docs (`README.md`, `Source-Code/README.md`, `apk/README.md`, `PROMPT.md`), and the release APK (`apk/FirstPR-1.0.0.apk`, `49.27 MB`).
- Preserved the existing React.js + Tailwind CSS web client and Node.js/Express.js API (`Source-Code/client/`, `Source-Code/server/`).
- Verified no `.env`, `local.properties`, `node_modules/`, `dist/`, `build/`, or `.dart_tool/` files were staged or committed.

---

## [179bb8c] - 2026-12-25 18:36:00 IST

- **Progression**: `3ce61e1` --> `179bb8c`
- **Old Commit Hash**: `3ce61e1`
- **New Commit Hash**: `179bb8c`
- **Timestamp (IST)**: `2026-12-25 18:36:00 IST`
- **Commit Message**: `feat(firstpr): push complete FirstPR full-stack application`
- **Remote**: `https://github.com/ramkumar24k22/MobileApplication.git` (`main`)

### Progression Summary
- Initialized Git in `Common-Template-main`, connected `origin` to `https://github.com/ramkumar24k22/MobileApplication.git`, and committed the complete **FirstPR** full-stack application cleanly on top of `origin/main` (`3ce61e1`) while preserving existing remote commit history.
- Replaced obsolete Flutter/draft files with the tested React.js + Tailwind CSS + Node.js + Express.js implementation (`91 files changed, 14604 insertions(+), 7404 deletions(-)`).
- Verified no `.env`, `node_modules/`, or `dist/` artifacts were committed (only `Source-Code/server/.env.example`).

---

## [unreleased] - 2026-12-25 18:31:00 IST

- **Status**: Working tree changes (not committed yet — no `.git` repository initialized in workspace)
- **Timestamp (IST)**: `2026-12-25 18:31:00 IST`
- **Summary**: `chore(brand): rename application from OpenSource Starter to FirstPR`

### Progression Summary
- Renamed the application display name, HTML `<title>` & meta description, UI branding (`LandingPage`, `Sidebar`, `TopBar`, `DashboardPage`), error messages, backup export filename (`firstpr-backup.json`), server `User-Agent` (`FirstPR-App/1.0`), server logs, package manifests/lockfiles (`firstpr`, `firstpr-client`, `firstpr-server`), test suite label, and READMEs to **FirstPR**.
- Preserved existing `localStorage` key names (`oss_starter_*`) so saved issues, preferences, and checklist progress are retained.
- Rebuilt production client bundle and re-ran server and client test suites.

---

## [unreleased] - 2026-12-25 18:20:00 IST

- **Status**: Working tree changes (not committed yet — no `.git` repository initialized in workspace)
- **Timestamp (IST)**: `2026-12-25 18:20:00 IST`
- **Summary**: `feat(details): add Issue Details page, interactive directory tree, docs parser, and dynamic Git guide`

### Progression Summary
- Extended the **Express.js backend** (`Source-Code/server/`) without removing existing endpoints:
  - Added `GET /api/issues/:owner/:repo/:number` to fetch live full issue details, labels, milestone, assignees, and recent comments.
  - Added `GET /api/repos/:owner/:repo/tree` using GitHub Git Trees API (`?recursive=1`) with shallow-first capping (`500` entries) and truncation flags.
  - Added `GET /api/repos/:owner/:repo/file?path=...` with path traversal protection (`sanitizeRepoFilePath`), binary detection, and `64 KB` preview cap.
  - Enhanced `getRepositoryGuide` with `CONTRIBUTING.md` fallback lookups (`.github/CONTRIBUTING.md`, `docs/CONTRIBUTING.md`, `contributing.md`), larger README/CONTRIBUTING previews (`12,000` chars), and `extractContributionHighlights()` to parse real Setup, Coding Standards, Testing, and PR Workflow sections.
- Added new **React frontend modules** (`Source-Code/client/`):
  - `src/utils/repoExplanations.js`: beginner-friendly explanations for important files/folders, nested folder-first `buildDirectoryTree()`, `formatFileSize()`, and `buildDynamicGitCommands()`.
  - `src/components/SafeMarkdownViewer.jsx`: XSS-safe pure React Markdown renderer supporting headings, lists, task lists, blockquotes, links, inline code, and copyable code blocks.
  - `src/components/DirectoryTree.jsx`: interactive expandable/collapsible directory tree with search filter, expand/collapse controls, important-file pills, explanation panel, and live text file preview.
  - `src/pages/IssueDetailsPage.jsx`: dedicated full-page issue workspace with 4 tabs (`Overview & Comments`, `Directory Tree`, `README & CONTRIBUTING`, `Checklist & Step Guide`), grouped Setup / Coding Standards / Testing checklists, dynamic Git commands personalized by repository and student GitHub username, copy buttons, completion checkboxes, progress indicators, and per-issue `localStorage` persistence (`oss_starter_issue_progress_v1`).
- Enhanced existing pages & wiring while preserving all prior features:
  - Updated `App.jsx`, `TopBar.jsx`, `LandingPage.jsx`, and `MyContributionsPage.jsx` so clicking **Details** on any issue opens `IssueDetailsPage` with smooth Back navigation.
  - Enhanced `ProjectGuidePage.jsx` with the interactive `DirectoryTree`, `SafeMarkdownViewer`, and extracted Project Guidelines tab.
  - Enhanced `ContributionGuidePage.jsx` with dynamic Git command personalization (target repo, optional issue number, student GitHub username, quick-fill from saved issues).
- Fixed bugs found during verification:
  - Relaxed trailing word boundaries in `extractContributionHighlights()` regexes so headings like `Installation`, `Development`, and `Testing` match accurately.
  - Added `window.scrollTo` stub in `client/src/test/setup.js` for jsdom compatibility.

### Verification Results
- `npm run test:server`: **6/6 passed** (`githubService.test.js`, including `extractContributionHighlights` and `sanitizeRepoFilePath`).
- `npm run test:client`: **12/12 passed** across 3 test files (`format.test.js`: 4, `repoExplanations.test.js`: 4, `App.test.jsx`: 4 including full `IssueDetailsPage` flow).
- `npm run build`: **Succeeded** (`dist/index.html` 1.09 kB, CSS 28.86 kB, JS 311.28 kB).
- Live GitHub REST API smoke test against real issue `saasframe-app/brightside-web#5`:
  - `/api/issues/saasframe-app/brightside-web/5`: `state: open`, `labels: 1`, `comments: 0`
  - `/api/repos/saasframe-app/brightside-web`: `defaultBranch: main`, `license: MIT`, `README` `560` chars, missing `CONTRIBUTING.md` handled gracefully
  - `/api/repos/saasframe-app/brightside-web/tree`: `11/11` entries returned
  - `/api/repos/saasframe-app/brightside-web/file?path=README.md`: `560` bytes returned (`binary: false`)
  - Path traversal (`../secret.env`): rejected with **HTTP 400**.
- Updated root `README.md`, `Source-Code/README.md`, and `CHANGELOG.md`.

---

## [unreleased] - 2026-12-25 17:53:00 IST

- **Status**: Working tree changes (not committed yet — no `.git` repository initialized in workspace)
- **Timestamp (IST)**: `2026-12-25 17:53:00 IST`
- **Summary**: `feat(app): build OpenSource Starter full-stack web application in Source-Code/`

### Progression Summary
- Preserved the existing template folder structure (`assets/`, `apk/`, `setup/`, `Source-Code/`) and implemented **OpenSource Starter** inside `Source-Code/`.
- Built the **Node.js + Express.js backend** (`Source-Code/server/`):
  - `src/config.js`: environment loader keeping optional `GITHUB_TOKEN` strictly server-side.
  - `src/services/githubService.js`: real GitHub REST API client with TTL caching, rate-limit header tracking, query sanitization, multi-label/language search merging, issue normalization, repository guide aggregation, and user contribution lookup.
  - `src/routes/issues.js`, `repos.js`, `users.js`: endpoints for `/api/issues`, `/api/issues/stats`, `/api/issues/languages`, `/api/repos/:owner/:repo`, `/api/users/:username`, and `/api/users/:username/contributions`.
  - `src/index.js`: Helmet security headers, CORS handling, `/api/health`, centralized error handling, and production static SPA serving for `client/dist`.
  - Added `server/.env.example` and updated root `.gitignore` to exclude `node_modules/`, `dist/`, and `.env`.
- Built the **React.js (Vite) + Tailwind CSS frontend** (`Source-Code/client/`):
  - Modern GitHub-inspired dark theme (`#0d1117`, `#161b22`, `#30363d`) with responsive layout and mobile sidebar drawer.
  - Implemented all 6 sidebar views (`Dashboard`, `Explore Issues`, `Project Guide`, `Contribution Guide`, `My Contributions`, `Profile`) plus the responsive `LandingPage`.
  - Integrated real search, language multi-select, `good first issue` / `help wanted` label filters, unassigned toggle, sorting, pagination, issue detail modal, saved issues with notes/status tracking, interactive contribution checklist, and localStorage persistence.
  - Added loading skeletons, spinners, AbortController cleanup, rate-limit quota bar, and descriptive error banners with retry actions.
- Fixed Windows/Node compatibility:
  - Updated `server/package.json` test script to `node --test`.
  - Added a clean in-memory `localStorage` shim in `client/src/test/setup.js` for Node 26 + Vitest/jsdom compatibility.
  - Scoped sidebar button queries in `client/src/test/App.test.jsx` using `within(sidebar)`.

### Verification Results
- Runtime installed via `winget`: Node.js `v26.15.1`, npm `11.21.3`.
- Static validation: JSON syntax checks, relative import resolution, and secret/XSS scan passed (`43` initial app/config files, `0` errors).
- `npm run test:server`: **4/4 passed** (`githubService.test.js`).
- `npm run test:client`: **7/7 passed** (`format.test.js`: 4, `App.test.jsx`: 3).
- `npm run build`: **Succeeded** (`dist/index.html` 1.09 kB, CSS 26.86 kB, JS 255.60 kB).
- Live GitHub REST API smoke test against running Express server (`http://localhost:5000`):
  - `/api/health`: `status: "ok"`, `authenticated: false`
  - `/api/issues/languages`: `18` languages, labels `good first issue, help wanted`
  - `/api/issues?languages=JavaScript&labels=good%20first%20issue&perPage=3`: `60305` total matches, `3` live issues returned, rate limit `9/10`
  - `/api/issues/stats?languages=Python`: `88777` good first issue, `90919` help wanted
  - `/api/repos/facebook/react`: `react/react`, `251583` stars, `MIT`, `hasContributingGuide: true`
  - `/api/users/octocat`: `@octocat`, `8` public repos, `26100` followers
  - `GET /`: HTTP `200`, served built React SPA containing `OpenSource Starter`.
- Updated root `README.md`, `Source-Code/README.md`, and `CHANGELOG.md`.

---

## [a2b4a70] - 2026-12-10 23:51:22 IST

- **Progression**: `a46535e` --> `57bde24` --> `a2b4a70`
- **Old Commit Hash**: `a46535e`
- **New Commit Hash**: `a2b4a70`
- **Timestamp (IST)**: `2026-12-10 23:51:22 IST`
- **Commit Message**: `chore(template): single-copy agent layout and 5-step build prompt`

### Progression Summary
Removed the duplicate root .agents/, keylogger/ and .opencode/commands copies so setup/ is the single home for the agent.
Added a root opencode.json that registers the nested skill, loads setup/AGENTS.md and defines /commit from setup/COMMIT_COMMAND.md.
Renamed the app folder SRC/ to Source-Code/ and rewrote PROMPT.md as a five-step build plan with commit checkpoints, screenshots, APK and AAB output.
Deleted the 53.63 MB apk/app-release.apk artifact and repointed setup docs, SKILL.md and update_changelog.py to setup/ paths.

### Keylogger Report
setup/keylogger/Windows/logs/2026-12-10__22-20-26.log (6.8 KB) covers this session in VS Code on application-02.
It records the OpenCode chat asking which files matter, the request to stop duplicating the agent, and the SRC to Source-Code rename.
It also shows edits to PROMPT.md, README.md and COMMIT_COMMAND.md, plus typing /commit.
A newer log, 2026-12-10__23-00-00.log, is empty, and no root keylogger/ logs exist because that folder was removed.

---

## [a46535e] - 2026-12-10 22:34:40 IST

- **Progression**: `None (Initial Commit)` --> `a46535e`
- **Old Commit Hash**: `None (Initial Commit)`
- **New Commit Hash**: `a46535e`
- **Timestamp (IST)**: `2026-12-10 22:34:40 IST`
- **Commit Message**: `first commit on the opencode`

### Progression Summary
Added the commit-progression-changelog-builder skill and the /commit slash command.
Documented the mandatory two-commit changelog workflow in AGENTS.md and PROMPT.md.
Promoted the keylogger to keylogger/ with logs/.gitkeep tracked and binaries/logs ignored.
Captured the initial project template (docs, assets, APK) in the repository's first commit.

### Keylogger Report
keylogger/Windows/logs/ contains only .gitkeep; no promoted-keylogger .log exists for this session.
The active keylogger is klog_main.exe (pid 11636) running from setup/keylogger/Windows/, writing to setup logs.
Its newest log, 2026-12-10__22-20-26.log, records the VS Code edits and git add/commit typing behind this commit.
No root-path keylog matched this commit; start the promoted keylogger/Windows copy to populate that folder.

---
