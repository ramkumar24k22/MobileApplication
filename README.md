# OpenSource Starter

OpenSource Starter helps students find real, beginner-friendly open-source issues through the GitHub REST API. It includes a responsive React dashboard, language preferences, issue search and filters, pagination, and a locally saved issue list.

## Requirements

- Node.js 20 or newer (includes npm)
- Internet access to reach `api.github.com`

## Install and run

From the repository root:

```powershell
cd Source-Code
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The Vite development server proxies `/api` requests to the Express server on port `4000`.

The public GitHub REST API works without credentials and has a lower unauthenticated rate limit. To increase it, add a personal access token to `Source-Code/.env`:

```dotenv
GITHUB_TOKEN=your_github_token
PORT=4000
```

The token is only read by Express and is never sent to the browser. Keep `.env` private; only `.env.example` belongs in version control.

## Production build

```powershell
cd Source-Code
npm run build
npm start
```

Express serves the compiled client and API from `http://localhost:4000`.

## What’s included

- GitHub issue search for open issues labelled `good first issue` or `help wanted`
- English-only issue titles, descriptions, and repository descriptions
- Explore Issues and Explore Repositories tabs with live repository descriptions, languages, stars, forks, and matching issues
- Issue descriptions, labels, creation dates, direct GitHub links, and View/Save actions
- Search, label and language filters, sorting, and GitHub-backed pagination
- Loading states, a Retry action, and separate API/rate-limit errors versus empty search results
- Saved issues and preferred programming languages persisted in browser localStorage
- Responsive dashboard, sidebar navigation, project and contribution guides, and profile
- API loading states and explicit GitHub/network error messages

Run the API tests with `npm test` from `Source-Code/`. Implementation details and progress are recorded in [CHANGELOG.md](./CHANGELOG.md).

## Project structure

| Folder | Purpose |
|---|---|
| `Source-Code/client/` | React, Vite, and Tailwind CSS application. |
| `Source-Code/server/` | Express API and GitHub REST API integration. |
| `Source-Code/` | App dependencies, setup instructions, and the retained Flutter scaffold. |
