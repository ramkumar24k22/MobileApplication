# OpenSource Starter

Full-stack app in this folder: a React + Vite + Tailwind CSS client and an Express API that reads public GitHub issue and repository data.

## Requirements

- Node.js 20+ and npm
- Network access to GitHub

## Development

```powershell
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` to the Express server at `http://localhost:4000`.

GitHub access works anonymously. To use an optional higher-rate-limit token, put `GITHUB_TOKEN=...` in `.env`. The token stays on the server and must never be added to client code or committed. `.env.example` is safe to keep in version control.

## Build and serve

```powershell
npm run build
npm start
```

Express serves the built app and API at `http://localhost:4000`. Set `PORT` in `.env` to change the server port.

## Tests

```powershell
npm test
```

User language preferences and saved issue details are stored in browser localStorage. GitHub searches return live issues; the application does not seed fake issue or activity data.
Explore Issues and Explore Repositories share the live results: repository cards show GitHub metadata and the beginner-friendly issues found in that result page.
Multiple selected languages match any selected language through merged per-language GitHub searches. Search, label filters, sorting, and issue-result pagination apply to both tabs.
GitHub/network failures (including rate limits) are shown separately from successful searches with no matches, with a Retry action for failed requests.
Issue and repository descriptions are filtered to English; incomplete repository metadata is identified on the affected card rather than shown in a global warning.
