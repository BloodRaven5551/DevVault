# DevVault

> An offline-first competitive programming workspace and analytics environment for SDEs and competitive programmers.

Paired with **[DevVault Companion](https://github.com/BloodRaven5551/DevVault-Companion)** (Chrome MV3 extension), DevVault lets you import full problem statements from **Codeforces** and **AtCoder**, read crisp offline **Markdown + KaTeX LaTeX**, code in an embedded **Monaco Editor**, compile and test **C++20** locally against imported samples, track notes/history/bookmarks, and analyze weak tags with rating-targeted recommendations.

---

## Features

- **Offline Problem Library**
  - SQLite-backed local storage with idempotent schema migrations
  - Non-destructive `POST /api/problems/refresh` metadata sync (never wipes imported statements or bookmarks)
  - Full `POST /api/problems/import` upsert pipeline for **DevVault Companion**
  - Live debounced search by title, tag, or problem ID + `All` / `Offline` / `Saved` / `Solved` filters
- **Offline Statement Viewer**
  - Bundled `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, and local KaTeX fonts (no CDN needed)
  - Structured sections: Statement, Input, Output, Constraints, Note, and side-by-side copyable Examples
- **Integrated Local Workspace**
  - Dedicated workspace folder per problem (`backend/workspace/<provider>/<problemId>/`)
  - Embedded **Monaco Editor** (`solution.cpp`, `C++20`, debounced auto-save, `Ctrl+S`)
  - Safe local `g++ -std=c++20 -O2 -pipe` runner with `AC` / `WA` / `TLE` / `RE` / `CE` verdicts, timing, timeouts, output caps, and temp binary cleanup
  - Auto-saved Markdown **Notes** (`notes.json`), **History** timeline (`submissions.json`), and **Bookmarks** (`☆ Save` / `★ Saved`)
  - Distinct **Solved**, **Attempted**, and **Saved** status tracking
- **Progress & Weak-Tag Analytics (`/analytics`)**
  - Optional official **Codeforces Handle Sync** (`user.info` + `user.status`, cached locally in SQLite)
  - KPIs (Solved, Attempted, Acceptance %, Streak, Offline Vault)
  - Rating distribution chart, verdict breakdown, and 30-day activity strip
  - Bayesian-smoothed **Tag Mastery / Weakness Score** ranking
  - Top 5 **Recommended Next Problems** targeting weak tags near your comfort rating

---

## Architecture

```text
Codeforces / AtCoder (Chrome Tab)
        │
        ▼
DevVault Companion (MV3 Extension)
  Content Script → Shared domToMarkdown → Service Worker → Popup
        │
        │  POST http://127.0.0.1:3000/api/problems/import
        ▼
DevVault Backend (Express + TypeScript, 127.0.0.1:3000)
  Routes → Controllers → Services → Repositories → SQLite
                              │
                              ├── WorkspaceManager (backend/workspace/)
                              ├── CodeRunnerService (local g++ C++20)
                              ├── CodeforcesSyncService (official CF API)
                              └── AnalyticsService (weak-tag recommender)
        ▲
        │  REST API
DevVault Frontend (React + Vite + TypeScript, localhost:5173)
  Problem List · Split-Pane IDE (KaTeX + Monaco + Runner) · Analytics
```

---

## Supported Providers

| Provider | Import via Companion | Metadata / History Sync |
| --- | --- | --- |
| **Codeforces** | ✅ (`problemset`, `contest`, `group`, `gym`) | ✅ Official `problemset.problems`, `user.info`, `user.status` |
| **AtCoder** | ✅ (`atcoder.jp/contests/*/tasks/*`) | — |
| **LeetCode** | 🚧 Planned | — |

---

## Tech Stack

- **Backend:** Node.js, Express 5, TypeScript, SQLite 3
- **Frontend:** React 19, TypeScript, Vite 8, React Router 7, Monaco Editor, `react-markdown` + KaTeX
- **Local Runner:** `g++` (C++20)
- **Extension:** [DevVault Companion](https://github.com/BloodRaven5551/DevVault-Companion) (Chrome Manifest V3, `@crxjs/vite-plugin`, Vite 8)

---

## Getting Started (Windows / PowerShell)

### Prerequisites
- Node.js 20+
- `g++` in `PATH` (e.g., MSYS2 UCRT64 or MinGW) for local C++20 execution
- Chrome (for DevVault Companion)

### 1. Start the Backend
```powershell
cd E:\DevVault\backend
npm install
npm run dev
```
Runs on `http://127.0.0.1:3000`.

### 2. Start the Frontend
```powershell
cd E:\DevVault\frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`.

### 3. Load DevVault Companion
```powershell
cd E:\DevVault-Companion
npm install
npm run build
```
Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `E:\DevVault-Companion\dist`.

---

## Project Structure

```text
DevVault/
├── backend/
│   ├── database/          # SQLite DB (gitignored)
│   ├── src/
│   │   ├── api/           # Routes & controllers (problems, bookmarks, workspaces, analytics)
│   │   ├── database/      # SQLite connection, schema.sql, idempotent migrations
│   │   ├── providers/     # Provider abstraction & Codeforces API provider
│   │   ├── repositories/  # Problem, Bookmark, Analytics repositories
│   │   ├── services/      # Problem, Bookmark, Workspace, CodeRunner, Sync, Analytics
│   │   └── workspace/     # WorkspaceManager, templates, FileManager
│   └── workspace/         # Local problem folders (gitignored)
├── frontend/
│   └── src/
│       ├── api/           # REST API clients
│       ├── components/    # ProblemMarkdown, WorkspaceEditorPane
│       ├── pages/         # ProblemListPage, ProblemDetailsPage, AnalyticsPage
│       ├── services/
│       └── types/
└── docs/                  # API, database, architecture, roadmap docs
```

---

## Documentation

- [docs/api.md](docs/api.md) — REST API reference
- [docs/database.md](docs/database.md) — SQLite schema & migrations
- [CHANGELOG.md](CHANGELOG.md) — Change history
- [TODO.md](TODO.md) — Progress checklist

---

## License

This project is licensed under the MIT License.
