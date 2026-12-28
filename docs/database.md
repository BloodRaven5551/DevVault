# Database

## Database Engine

SQLite (`backend/database/devvault.db`)

## Initialization & Migrations

`initializeDatabase()` returns a `Promise` that runs before the HTTP server starts listening. On startup it:

1. Applies `schema.sql` (`CREATE TABLE IF NOT EXISTS ...`).
2. Runs idempotent `ALTER TABLE` migrations for missing `problems` columns.
3. Normalizes `problems.provider` to lowercase.
4. Creates a unique index `idx_provider_problem` on `(provider, provider_problem_id)`.

## Tables

### `problems`

| Column | Type | Notes |
|---|---|---|
| `id` | `TEXT PRIMARY KEY` | New imports use `<provider>-<providerProblemId>`; legacy IDs are preserved |
| `provider` | `TEXT NOT NULL` | Lowercase provider key (e.g. `codeforces`) |
| `provider_problem_id` | `TEXT NOT NULL` | Unique per provider |
| `title` | `TEXT NOT NULL` | Problem title |
| `url` | `TEXT` | Canonical problem URL |
| `difficulty` | `TEXT` | `Easy`, `Medium`, `Hard`, or `Unrated` |
| `rating` | `INTEGER` | Optional numeric rating |
| `tags` | `TEXT` | JSON array of strings |
| `time_limit` | `TEXT` | e.g. `1 second` |
| `memory_limit` | `TEXT` | e.g. `256 megabytes` |
| `statement` | `TEXT` | Problem description (Markdown + LaTeX) |
| `input_spec` | `TEXT` | Input format specification |
| `output_spec` | `TEXT` | Output format specification |
| `examples` | `TEXT` | JSON array of `{ input, output, explanation? }` |
| `constraints` | `TEXT` | Optional constraints |
| `note` | `TEXT` | Optional problem note / explanations |
| `editorial` | `TEXT` | Optional editorial |
| `last_updated` | `DATETIME` | Auto-updated timestamp |

### `bookmarks`

- `problem_id` (`TEXT PRIMARY KEY`, FK → `problems.id` `ON DELETE CASCADE`)
- `created_at` (`DATETIME`)

### `settings`

- `key` (`TEXT PRIMARY KEY`) — e.g. `codeforces_handle`, `codeforces_profile`, `codeforces_last_sync`
- `value` (`TEXT NOT NULL`)

### `external_submissions`

- `id` (`INTEGER PRIMARY KEY`) — official Codeforces submission ID
- `handle` (`TEXT NOT NULL`)
- `provider` (`TEXT NOT NULL`)
- `provider_problem_id` (`TEXT NOT NULL`)
- `title` (`TEXT NOT NULL`)
- `rating` (`INTEGER`)
- `tags` (`TEXT` JSON array)
- `verdict` (`TEXT NOT NULL`)
- `programming_language` (`TEXT`)
- `submitted_at` (`INTEGER NOT NULL` Unix seconds)

## Repository Layer

All SQL access stays in repositories (`ProblemRepository`, `BookmarkRepository`), sharing `problemRowMapper.ts`. Both provider refreshes (`upsertMetadataAll`) and Companion imports (`upsertProblem`) are non-destructive and preserve bookmarks and existing problem data.
