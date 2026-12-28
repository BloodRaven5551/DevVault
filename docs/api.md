# REST API

## GET /api/problems

Returns cached problems. If the cache is empty, metadata is fetched from configured providers and stored locally.

## POST /api/problems/refresh

Performs a non-destructive metadata refresh from configured providers. Updates `title`, `url`, `difficulty`, `rating`, and `tags` without overwriting imported statements, examples, notes, or bookmarks.

Response (`200 OK`):

```json
{
  "message": "Problem cache refreshed successfully."
}
```

## POST /api/problems/import

Imports or updates a structured problem (used by DevVault Companion).

Required fields: `provider`, `providerProblemId`, `title`, `statement`.
Optional fields: `url`, `rating`, `tags`, `timeLimit`, `memoryLimit`, `input`, `output`, `examples` (`{ input, output, explanation? }[]`), `constraints`, `note`, `editorial`.

- Returns `201 Created` when inserting a new problem (`created: true`).
- Returns `200 OK` when updating an existing problem (`created: false`).
- Preserves existing problem `id` (including legacy IDs) and bookmarks.
- Creates the workspace if missing, or updates only `problem.json` if the workspace already exists (preserving `solution.cpp`, `notes.json`, `submissions.json`, and `metadata.json`).
- Returns `400 Bad Request` on invalid payloads.

## GET /api/problems/search?q=<query>

Searches cached problems by title, tags, or `provider_problem_id`.

## GET /api/problems/:id

Returns a single problem by ID and automatically creates its local workspace if missing. Returns `404` if not found.

## GET /api/bookmarks

Returns all bookmarked problems.

## POST /api/bookmarks/:id

Adds a bookmark for a problem ID.

## DELETE /api/bookmarks/:id

Removes a bookmark for a problem ID.

## GET /api/workspaces/:id

Returns the problem's local workspace files (`code`, `language`, `metadata`, `notes`, `submissions`). Automatically creates missing starter files.

## PUT /api/workspaces/:id/solution

Saves `{ code, language? }` to `solution.cpp` and updates `metadata.json` (`lastEdited`, `language`).

## PUT /api/workspaces/:id/notes

Saves `{ user, insights? }` to `notes.json`.

## POST /api/workspaces/:id/run

Compiles `solution.cpp` locally with `g++ -std=c++20 -O2 -pipe` and executes either:
- `mode: "samples"` — runs all imported `examples`, appends a `SubmissionRecord` to `submissions.json`, and returns `AC` / `WA` / `TLE` / `RE` verdicts with `timeMs`, expected output, actual output, and updated `submissions`.
- `mode: "custom"` — runs `customInput` and returns `DONE` / `TLE` / `RE` with stdout, stderr, and `timeMs`.

Returns `status: "CE"` with `compileError` on compilation errors, or `status: "COMPILER_NOT_FOUND"` if `g++` is unavailable.

## GET /api/analytics

Returns offline-capable analytics combining local workspace submissions and synced Codeforces history: KPIs, rating distribution, verdict breakdown, 30-day activity, Bayesian-smoothed tag mastery / weakness scores, and top 5 recommended next problems.

## POST /api/analytics/sync

Body: `{ "handle": "<codeforces_handle>" }`

Fetches user info and up to 1,000 recent submissions from the official Codeforces API (`user.info` + `user.status`), caches them locally in SQLite, and returns the updated analytics snapshot.
