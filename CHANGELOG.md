# Changelog

All notable changes to DevVault will be documented here.

## [Unreleased]

## Added

- Added progressive Hint engine (`HintService`, `GET /api/workspaces/hint-status`, `POST /api/workspaces/:id/hint`, and `Hints` tab in `WorkspaceEditorPane`) using local Ollama when available and built-in offline tag/linter heuristics as fallback.
- Added offline CP Bug & Complexity Linter (`CodeLintService`, `POST /api/workspaces/:id/lint`, and `Lint` tab in `WorkspaceEditorPane`) with rough complexity estimation and C++/C/Python pitfall checks.
- Added SM-2 Spaced-Repetition Review Engine (`review_schedule` table, `ReviewRepository`, `ReviewService`, `/api/reviews`, `/reviews` page, auto-enrollment on local `AC`, and inline grade bar on solved problem pages).
- Added offline SVG Graph / Tree Visualizer (`GraphVisualizer.tsx`, `Graph` tab in `WorkspaceEditorPane`) supporting unweighted/weighted edge lists, Tree/Circle layouts, Directed/Undirected mode, Skip 1st line toggle, self-loops, and draggable nodes.
- Added draggable split-pane divider (`30%–70%`, persisted in `localStorage`) between problem statement and Monaco editor in `ProblemDetailsPage`.
- Added `Write | Preview` Markdown + KaTeX toggle on the `Notes` tab in `WorkspaceEditorPane`.
- Added built-in CP Stress Tester (`StressTestService`, `GET /api/workspaces/:id/stress-files`, `POST /api/workspaces/:id/stress`, and `Stress` tab in `WorkspaceEditorPane`) comparing any supported main solution against `brute.cpp` using `gen.py`, with exact counterexample display and `Send to Custom Input`.
- Added 5 curated built-in Study Plans (`CP Starter 50`, `Core DSA & DP 50`, `Classic 75 Mix`, `AtCoder ABC Practice 40`, and adaptive `Weak-Tag Booster 20`) with one-click `Install Pack` and `Install & Queue` buttons on `/packs`.
- Added inline `+ Pack` dropdown on every problem card and `+ Pack from Filter` bulk button on `ProblemListPage` (`POST /api/collections/:id/from-filter`).
- Added 16-language registry (`backend/src/config/languages.ts`) supporting C++20, C17, Python 3, PyPy 3, JavaScript (Node), TypeScript (Node), Java, Kotlin, Rust, Go, C#, Ruby, PHP, Perl, Dart, and Haskell with live runtime detection (`GET /api/workspaces/languages`).
- Generalized `CodeRunnerService` and `WorkspaceManager` so every language stores its own file (`solution.cpp`, `solution.py`, `Main.java`, etc.) and compiles/runs safely in an isolated temp dir.
- Added Study Packs / Collections (`collections` + `collection_items` SQLite tables, `/api/collections`, `/packs` page, `+ Pack` dropdown on `ProblemDetailsPage`, and one-click `Queue Missing`).
- Added `/api/sync/submit-queue` handoff endpoints (`GET`, `POST /:id`, `DELETE`) with 10-minute expiration for zero-copy-paste Companion submit auto-fill.
- Updated `SyncPage` button to `Send to Submit ↗` (queues handoff for Companion while keeping clipboard copy as fallback).
- Added Sync Center (`/sync`) and `/api/sync` routes (`GET /status`, `POST /all`, `GET /solution/:id`).
- Added live local storage reporting (`devvault.db` + `workspace/` sizes) and `Local AC` / `Pending Submit` vs `Verified AC` submission reconciliation.
- Added one-click `Copy Code & Open Submit` workflow launching the official Codeforces/AtCoder submit page with `solution.cpp` copied to clipboard.
- Added persistent `download_queue` SQLite table and `/api/queue` API (`enqueue`, `next`, `complete`, `retry-failed`, `reset-stuck`, `clear`).
- Added `/queue` management page with progress bar and one-click `Queue 20` button on the catalog page (filter by provider/rating/search and queue missing problems for Companion batch download).
- Bundled `monaco-editor` locally via `src/monacoSetup.ts` (zero CDN dependency—editor works completely offline).
- Added `AtCoderProvider` (`backend/src/providers/atcoder/`) using the official public Kenkoooo problems & difficulty JSON APIs.
- Added fast server-side catalog pagination and filtering (`GET /api/problems/catalog`) with provider, rating range, search, `Offline`, and `Saved` filters.
- Added `WorkspaceManager.listExistingWorkspaceKeys()` single-scan helper for fast status enrichment across 10,000+ problems.
- Added single-server offline mode: Express serves `frontend/dist` with SPA fallback while keeping JSON health check at `GET /` for Companion and `GET /api/health`.
- Added root `package.json` `build` and `start` scripts.
- Added `settings` and `external_submissions` SQLite tables for offline Codeforces handle sync history.
- Added `AnalyticsRepository`, `CodeforcesSyncService` (official `user.info` + `user.status` APIs), and `AnalyticsService` merging local runs and synced Codeforces history.
- Added Bayesian-smoothed weak-tag scoring and rating-targeted practice problem recommendations (`GET /api/analytics`, `POST /api/analytics/sync`).
- Added `/analytics` dashboard page with KPIs, rating distribution chart, verdict breakdown, 30-day activity strip, recommended next problems, and sortable Tag Mastery table.
- Added `PUT /api/workspaces/:id/notes` endpoint and automatic submission logging to `submissions.json` on sample runs.
- Enriched problem list, search, and detail APIs with `bookmarked`, `solved`, and `attempted` status flags (keeping all three concepts distinct).
- Added `Notes` (auto-saved to `notes.json`) and `History` timeline tabs inside `WorkspaceEditorPane`, plus instant status updates after sample runs.
- Added Bookmark toggle (`☆ Save` / `★ Saved`) and status badges to `ProblemDetailsPage` and `Saved`/`Solved` filters + solved counter to `ProblemListPage`.
- Added workspace REST APIs: `GET /api/workspaces/:id`, `PUT /api/workspaces/:id/solution`, and `POST /api/workspaces/:id/run` (`AC` / `WA` / `TLE` / `RE` / `CE` verdicts using local `g++ -std=c++20`).
- Added `CodeRunnerService` and `WorkspaceService` with safe `execFile`/`spawn` execution, timeouts, output caps, and temp binary cleanup.
- Implemented `loadSolution`, `saveSolution`, `loadMetadata`, `saveMetadata`, `loadNotes`, `loadSubmissions`, and `ensureWorkspace` in `WorkspaceManager`.
- Added default C++20 starter template in `backend/src/workspace/templates/solution.cpp`.
- Added split-pane Monaco Editor workspace and sample/custom test runner panel to `ProblemDetailsPage` with debounced auto-save and `Ctrl+S`.
- Added `ProblemMarkdown` component (`react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `katex`) for offline Markdown and LaTeX rendering.
- Upgraded `ProblemDetailsPage` to display limits, tags, rendered statement/input/output/constraints/note, side-by-side copyable sample examples, and a fallback banner for metadata-only problems.
- Upgraded `ProblemListPage` with live debounced search (`GET /api/problems/search`), `All` / `Offline Ready` filter, and problem counters.
- Added `POST /api/problems/import` endpoint with request validation for importing structured problems from DevVault Companion.
- Added idempotent SQLite migrations for `url`, `time_limit`, `memory_limit`, `input_spec`, `output_spec`, `examples`, `constraints`, `note`, and `editorial`, plus provider normalization and a unique `(provider, provider_problem_id)` index.
- Added shared `problemRowMapper` helper for `ProblemRepository` and `BookmarkRepository`.
- Added `WorkspaceManager.updateProblemSnapshot()` to refresh `problem.json` without touching user files.
- Introduced React Router for frontend navigation.
- Added Problem Details page.
- Made problem cards clickable.
- Added dedicated `GET /api/problems/:id` frontend API.
- Integrated frontend with automatic workspace creation.
- Reorganized project structure into separate frontend and backend applications.

## Changed

- `Install & Download` on built-in Study Plans, `Download Missing` on custom packs, and `+ Pack from Filter` now automatically queue missing problems for Companion background download.
- Rewrote `README.md` with full architecture diagram, feature list, supported providers, and Windows/PowerShell setup guide.
- Updated `TODO.md` to reflect completed Companion, Workspace, Runner, Analytics, and AtCoder milestones.
- Removed unused `BrowserManager.ts`, `ProblemFetcher.ts`, `playwright` dependency (from `backend/package.json`), and `cheerio` dependencies (from root `package.json`).
- Removed Playwright browser startup from `backend/src/index.ts`, bound server to `127.0.0.1`, tightened CORS to local/extension origins, and raised JSON body limit to `2mb`.
- Fixed `initializeDatabase()` to return a real `Promise` and resolve `schema.sql` / workspace templates cleanly in both `src` and `dist` builds.
- Changed `ProblemService.refreshProblems()` to perform non-destructive metadata upserts instead of deleting all problems and cascading bookmarks.
- Fixed unrated Codeforces problems mapping to `"Unrated"` instead of `"Easy"`, and standardized provider name to lowercase `"codeforces"`.
- Refactored frontend into page-based architecture.
- Moved frontend into its own standalone Vite project.

---

## [0.1.0] - In Progress

### Added
- React + Vite frontend
- Provider abstraction
- Backend server