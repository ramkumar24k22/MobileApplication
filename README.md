# FirstPR

Full-stack app with a **React.js** web client, **Flutter** Android client, and **Node.js/Express.js** backend to help students discover beginner-friendly GitHub issues labelled `good first issue` and `help wanted`.

This repository preserves the existing template structure (`Source-Code/`, `assets/`, `apk/`, `setup/`), with the full-stack application located in [Source-Code/](Source-Code/).

---

## Features

- **Modern GitHub-Inspired Dark Theme**: Clean dark palette (`#0d1117` / `#161b22` / `#30363d`) with responsive landing page and dashboard.
- **Sidebar Navigation** (desktop fixed sidebar + mobile drawer):
  - **Dashboard** — live GitHub counts, preferred language selector, and personalized recent issues.
  - **Explore Issues** — keyword search, language multi-select, `good first issue` / `help wanted` label filters, unassigned toggle, sorting, and pagination.
  - **Issue Details Page** — full dedicated page for any issue displaying live GitHub description, labels, milestone, comments, repository summary card, **interactive directory tree with beginner-friendly file/folder explanations & live file preview**, rendered `README.md` / `CONTRIBUTING.md` with extracted project-specific guidelines, **contribution checklist** (Setup, Coding Standards, Testing Requirements), and an **interactive step-by-step Git workflow with dynamic copy-ready commands** tailored to the selected repository and student GitHub username.
  - **Project Guide** — live repository analyzer featuring the interactive directory tree, language breakdown, rendered `README.md`, `CONTRIBUTING.md` (including `.github/` and `docs/` fallbacks), extracted project guidelines, and starter issues.
  - **Contribution Guide** — interactive step-by-step workflow checklist (saved in `localStorage`) with dynamic Git commands based on selected repository, issue number, and GitHub username.
  - **My Contributions** — saved/bookmarked issues manager with status tracking, personal notes, quick link back to Issue Details, and live GitHub PR and opened issue lookup by username.
  - **Profile** — persistent preferences (languages, username, default filters, page size), JSON export/reset, and backend API auth status indicator.
- **Real GitHub REST API Integration**: Zero dummy data — every issue, repository detail, count, and user contribution is fetched live from `https://api.github.com` through the Express backend.
- **Secure API Credentials**: Optional `GITHUB_TOKEN` is loaded solely inside `Source-Code/server/.env` on the Node.js server and never exposed to the browser.
- **Caching, Loading Indicators & Error Handling**: In-memory TTL caching, rate-limit quota indicator, skeleton loaders, AbortController cancellation, and clear error banners with retry actions.
- **Flutter Android Client**: Search and filter beginner-friendly issues, inspect issue details, open issues on GitHub, save issues on device, sign in with GitHub OAuth Device Flow, and view a GitHub profile.

---

## Frontend & Backend Tech Stack

### Frontend (User Interface)
- **Web App (`Source-Code/client/`)**
  - **React.js** (`^18.3.1`) — builds all pages & components (Dashboard, Explore Issues, Issue Details, Project Guide, Contribution Guide, My Contributions, Profile, AI Help Assistant)
  - **Tailwind CSS** (`^3.4.17`) + **PostCSS / Autoprefixer** — responsive dark-blue, cyan & green UI styling
  - **Vite** (`^6.0.7`) — dev server (`http://localhost:5173`) & production bundler
  - **Lucide React** (`^0.469.0`) — icons
  - **Custom SVG Charts** — 6-month activity bar chart, label donut chart & circular learning progress ring
  - **`localStorage`** — saves profile, preferences, bookmarks, checklist progress & AI chat history
- **Mobile App (`Source-Code/flutter_app/`)**
  - **Flutter** (`3.50.4`) & **Dart** (`3.14.4`) with **`material_ui`** (`^1.1.0`) — Android client (`apk/FirstPR-1.1.1.apk`, opens directly to Dashboard without login)
  - **`shared_preferences`**, **`flutter_secure_storage`**, **`url_launcher`**, **`http`**

### Backend (Server & API)
- **Server (`Source-Code/server/`)**
  - **Node.js** (`v26.15.1`) — JavaScript runtime
  - **Express.js** (`^4.21.2`) — REST API server (`http://localhost:5000`) & static SPA hosting
  - **GitHub REST API (`https://api.github.com`)** — live source for issues, labels, repos, directory trees, files, README/CONTRIBUTING docs, user profiles & PRs
  - **`dotenv`** (`^16.4.7`) — loads optional `GITHUB_TOKEN` securely on the server (`.env`)
  - **`helmet`** (`^8.0.0`) & **`cors`** (`^2.8.5`) — security headers & cross-origin access
  - **In-memory TTL Cache** — reduces duplicate GitHub API calls & tracks rate-limit quota

### How They Connect
- **Local Development**: `React (localhost:5173)` → proxies `/api/*` → `Express (localhost:5000)` → `GitHub REST API`
- **Production (GitHub Pages)**: `React (github.io)` → calls `https://api.github.com` directly when no backend server is running
- **Production (Render)**: `React` / `Flutter APK` → `Express API (render.yaml)` → `GitHub REST API`

---

## Repository Structure

```text
Common-Template-main/
├── Source-Code/              # FirstPR full-stack application
│   ├── package.json          # Runner scripts (install:all, dev, build, start, test:*)
│   ├── README.md             # Detailed app architecture & commands
│   ├── flutter_app/          # Flutter Android client
│   ├── server/               # Node.js + Express.js GitHub REST API proxy
│   │   ├── .env.example      # Safe env template (copy to server/.env)
│   │   ├── package.json
│   │   ├── src/
│   │   └── test/
│   └── client/               # React.js (Vite) + Tailwind CSS frontend
│       ├── package.json
│       ├── vite.config.js
│       ├── tailwind.config.js
│       └── src/
├── assets/                   # Screenshots & static repository assets
├── apk/                      # Release APK/AAB output folder
├── setup/                    # Preserved template setup & agent files
├── README.md
└── CHANGELOG.md
```

The Flutter Android client lives in `Source-Code/flutter_app/` and uses the
existing Express API. `render.yaml` configures a Render Blueprint for deploying
that API. After deploying it, configure the generated HTTPS base URL in the
app's Settings. Run `flutter build apk --release` from the Flutter app folder;
the output APK can be copied into `apk/`.

---

## Prerequisites

- **Node.js** `>= 18.0.0` (verified with `v26.15.1`)
- **npm** (verified with `11.21.3`)
- Optional: A GitHub Personal Access Token (public read-only scope) to increase GitHub REST API rate limits.

---

## Installation

```powershell
cd Source-Code
npm run install:all
```

---

## Environment Setup (Optional)

Copy the environment template and configure `GITHUB_TOKEN` only on the backend:

```powershell
Copy-Item Source-Code\server\.env.example Source-Code\server\.env
```

```env
PORT=5000
GITHUB_TOKEN=your_github_token_here
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
CACHE_TTL_SECONDS=120
NODE_ENV=development
```

- Leave `GITHUB_TOKEN` blank to run in public unauthenticated mode.
- `.env` is ignored by `.gitignore` and never sent to the frontend.

---

## Execution Commands

### Run Frontend & Backend in Development
```powershell
cd Source-Code
npm run dev
```
- Frontend (Vite + React): `http://localhost:5173`
- Backend API (Express): `http://localhost:5000/api/health`

### Run Frontend or Backend Individually
```powershell
cd Source-Code
npm run dev:server
npm run dev:client
```

### Build & Run in Production
```powershell
cd Source-Code
npm run build
npm start
```
Express serves both `/api/*` and the built React app from `Source-Code/client/dist` at `http://localhost:5000`.

### Run Tests
```powershell
cd Source-Code
npm run test:server   # Node.js built-in test runner
npm run test:client   # Vitest + React Testing Library
```
