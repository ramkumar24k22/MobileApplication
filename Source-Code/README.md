# FirstPR — Source Code

Full-stack web application helping students discover real GitHub issues labelled `good first issue` and `help wanted`, inspect repository documentation, learn the open-source PR workflow, and track saved issues locally.

## Folder Structure

```text
Source-Code/
├── package.json              # Root scripts to install, run, and build client + server
├── server/                   # Node.js + Express.js REST API proxy for GitHub
│   ├── .env.example          # Environment template (copy to .env; never commit .env)
│   ├── package.json
│   ├── src/
│   │   ├── config.js         # Env loader (GITHUB_TOKEN, PORT, CORS, cache TTL)
│   │   ├── index.js          # Express server, security headers, CORS, SPA fallback
│   │   ├── routes/
│   │   │   ├── issues.js     # GET /api/issues, /stats, /languages, /:owner/:repo/:number
│   │   │   ├── repos.js      # GET /api/repos/:owner/:repo, /tree, /file
│   │   │   └── users.js      # GET /api/users/:username, /:username/contributions
│   │   └── services/
│   │       └── githubService.js  # Real GitHub REST API client, caching, tree/file/doc parsing
│   └── test/
│       └── githubService.test.js
└── client/                   # React.js (Vite) + Tailwind CSS frontend
    ├── package.json
    ├── vite.config.js        # Dev proxy /api -> http://localhost:5000
    ├── tailwind.config.js    # GitHub-inspired dark theme tokens
    ├── index.html
    └── src/
        ├── api/client.js
        ├── components/       # Sidebar, TopBar, IssueCard, DirectoryTree, SafeMarkdownViewer, etc.
        ├── data/guides.js    # Static educational guide text & language color map
        ├── hooks/            # useLocalStorage, useDebouncedValue
        ├── pages/            # Landing, Dashboard, Explore Issues, Issue Details, Project Guide,
        │                     # Contribution Guide, My Contributions, Profile
        ├── utils/            # format.js, repoExplanations.js (tree builder, explanations, Git commands)
        └── test/             # Vitest unit & component tests
```

## Prerequisites

- **Node.js** `>= 18.0.0` (includes `npm` and built-in `fetch` / `node --test`)
- Optional: A GitHub Personal Access Token (public read-only scope) to raise GitHub REST API rate limits.

## Installation

```powershell
cd Source-Code
npm run install:all
```

## Environment Configuration (Optional but Recommended)

Copy the backend environment template and add your token **only** on the server side:

```powershell
Copy-Item server\.env.example server\.env
```

Edit `server/.env`:

```env
PORT=5000
GITHUB_TOKEN=your_github_token_here
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
CACHE_TTL_SECONDS=120
NODE_ENV=development
```

- `GITHUB_TOKEN` is never exposed to the browser or returned in API responses.
- Leave `GITHUB_TOKEN` blank to use the unauthenticated public GitHub REST API (subject to lower rate limits).

## Execution Commands

### Development (Frontend + Backend together)
```powershell
cd Source-Code
npm run dev
```
- React frontend: http://localhost:5173
- Express API proxy: http://localhost:5000/api/health

### Run Separately
```powershell
npm run dev:server   # Express API on port 5000
npm run dev:client   # Vite React dev server on port 5173
```

### Production Build & Start
```powershell
cd Source-Code
npm run build        # Outputs static React bundle to client/dist
npm start            # Express serves both /api/* and client/dist on port 5000
```

### Tests
```powershell
cd Source-Code
npm run test:server  # Node.js built-in test runner
npm run test:client  # Vitest + React Testing Library
```
