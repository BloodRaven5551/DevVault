# REST API

## GET /api/health

Returns backend health status JSON (also returned on `GET /` when the client does not request `text/html`, keeping DevVault Companion compatible in single-server mode).

## GET /api/problems

Returns cached problems (first page of up to 100 items if cached; otherwise fetches from configured providers).

## GET /api/problems/catalog

Returns paginated problems with SQL-level filtering and summary stats (`totalProblems`, `offlineCount`, `bookmarkedCount`, `solvedCount`, `providers`).

Query params: `q`, `provider` (`codeforces`, `atcoder`, `all`), `minRating`, `maxRating`, `offlineOnly` (`true`), `savedOnly` (`true`), `page` (default `1`), `limit` (default `40`, max `200`).

## POST /api/problems/refresh

Performs a resilient, non-destructive metadata refresh from all configured providers (`codeforces`, `atcoder`). Updates `title`, `url`, `difficulty`, `rating`, and `tags` without overwriting imported statements, examples, notes, or bookmarks.

## POST /api/problems/import

Imports or updates a structured problem (used by DevVault Companion).

Required fields: `provider`, `providerProblemId`, `title`, `statement`.
Optional fields: `url`, `rating`, `tags`, `timeLimit`, `memoryLimit`, `input`, `output`, `examples` (`{ input, output, explanation? }[]`), `constraints`, `note`, `editorial`.

- Returns `201 Created` when inserting a new problem (`created: true`).
- Returns `200 OK` when updating an existing problem (`created: false`).
- Preserves existing problem `id` (including legacy IDs) and bookmarks.
- Creates the workspace if missing, or updates only `problem.json` if the workspace already exists.
- Returns `400 Bad Request` on invalid payloads.

## GET /api/problems/search?q=<query>

Searches cached problems by title, tags, or `provider_problem_id` (capped at 100 results).

## GET /api/problems/:id

Returns a single problem by ID and automatically creates its local workspace if missing. Returns `404` if not found.

## GET /api/bookmarks

Returns all bookmarked problems.

## POST /api/bookmarks/:id

Adds a bookmark for a problem ID.

## DELETE /api/bookmarks/:id

Removes a bookmark for a problem ID.

## GET /api/workspaces/:id

Returns the problem's local workspace files (`code`, `language`, `metadata`, `notes`, `submissions`, `status`).

## PUT /api/workspaces/:id/solution

Saves `{ code, language? }` to `solution.cpp` and updates `metadata.json`.

## PUT /api/workspaces/:id/notes

Saves `{ user, insights? }` to `notes.json`.

## POST /api/workspaces/:id/run

Compiles `solution.cpp` locally with `g++ -std=c++20 -O2 -pipe` and executes either:
- `mode: "samples"` — runs all imported `examples`, appends a `SubmissionRecord` to `submissions.json`, and returns `AC` / `WA` / `TLE` / `RE` verdicts with `timeMs`, expected output, actual output, and updated `submissions`.
- `mode: "custom"` — runs `customInput` and returns `DONE` / `TLE` / `RE` with stdout, stderr, and `timeMs`.

## GET /api/workspaces/:id/stress-files

Loads (or returns starter templates for) `brute.cpp` and `gen.py` inside the problem workspace.

## POST /api/workspaces/:id/stress

Runs randomized stress testing comparing the main solution against `brute.cpp` using `gen.py` (up to 200 iterations). Returns `PASS`, `FAIL` (with smallest caught `counterexample`), `CE`, or `ERROR`.

## POST /api/workspaces/:id/lint

Body: `{ "code": "...", "language": "cpp" }`

Runs an offline static analyzer estimating rough time complexity and detecting common CP pitfalls (`std::endl`, missing fast I/O, `unordered_map` hack risk, large local stack arrays, `pow()` precision risk, slow Python `input()` / `pop(0)`, missing recursion limit).

## GET /api/workspaces/hint-status

Checks whether a local Ollama server is reachable (`OLLAMA_URL`, default `http://127.0.0.1:11434`) and reports the selected model.

## POST /api/workspaces/:id/hint

Body: `{ "level": "nudge" | "approach" | "edge_case", "code"?: "...", "language"?: "cpp" }`

Returns a progressive Socratic hint without spoiling full solution code, using local Ollama when running or built-in offline tag + linter heuristics as fallback.

## GET /api/analytics

Returns offline-capable analytics combining local workspace submissions and synced Codeforces history: KPIs, rating distribution, verdict breakdown, 30-day activity, Bayesian-smoothed tag mastery / weakness scores, and top 5 recommended next problems.

## POST /api/analytics/sync

Body: `{ "handle": "<codeforces_handle>" }`

Fetches user info and up to 1,000 recent submissions from the official Codeforces API (`user.info` + `user.status`), caches them locally in SQLite, and returns the updated analytics snapshot.

## GET /api/queue / POST /api/queue/*

Persistent offline download queue consumed by DevVault Companion:
- `GET /api/queue` — list queue items and summary counts
- `POST /api/queue/enqueue` — enqueue by `problemIds`, `savedOnly`, or `filter` (`q`, `provider`, `minRating`, `maxRating`, `limit`)
- `POST /api/queue/next` — claim next pending item atomically
- `POST /api/queue/:id/complete` — mark item `done` or `failed`
- `POST /api/queue/retry-failed` / `POST /api/queue/reset-stuck`
- `DELETE /api/queue/completed` / `DELETE /api/queue/:id` / `DELETE /api/queue`

## GET /api/sync/status

Returns offline-capable sync state: catalog stats, handle sync timestamp, download queue summary, exact local disk usage (`databaseBytes` + `workspaceBytes`), and reconciled `pendingSubmit` (`Local AC`) vs `verified` (`Verified AC`) submissions.

## POST /api/sync/all

Optional body: `{ "handle": "<codeforces_handle>" }`

Runs a full catalog refresh (Codeforces + AtCoder) and, if a handle is configured, pulls official Codeforces `user.status` verdicts to promote `Local AC` solves to `Verified AC`.

## GET /api/sync/solution/:id

Returns `{ problemId, provider, providerProblemId, submitUrl, language, code }` for the one-click **Copy Code & Open Submit** flow.

## GET /api/reviews

Returns SM-2 spaced-repetition state (`due`, `upcoming`, `stats: { dueCount, scheduledCount, masteredCount }`).

## POST /api/reviews/:id/grade

Body: `{ "grade": "again" | "hard" | "good" | "easy" }`

Computes the next SM-2 interval and ease factor and returns the updated schedule.

## DELETE /api/reviews/:id

Removes a problem from the review schedule.
