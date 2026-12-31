CREATE TABLE IF NOT EXISTS problems (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    provider_problem_id TEXT NOT NULL,

    title TEXT NOT NULL,
    url TEXT,
    difficulty TEXT,
    rating INTEGER,

    tags TEXT,
    time_limit TEXT,
    memory_limit TEXT,
    statement TEXT,
    input_spec TEXT,
    output_spec TEXT,
    examples TEXT,
    constraints TEXT,
    note TEXT,
    editorial TEXT,

    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_provider
ON problems(provider);

CREATE INDEX IF NOT EXISTS idx_rating
ON problems(rating);


CREATE TABLE IF NOT EXISTS bookmarks (
    problem_id TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_created_at
ON bookmarks(created_at);


CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);


CREATE TABLE IF NOT EXISTS external_submissions (
    id INTEGER PRIMARY KEY,
    handle TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'codeforces',
    provider_problem_id TEXT NOT NULL,
    title TEXT NOT NULL,
    rating INTEGER,
    tags TEXT,
    verdict TEXT NOT NULL,
    programming_language TEXT,
    submitted_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_external_submissions_handle
ON external_submissions(LOWER(handle));

CREATE INDEX IF NOT EXISTS idx_external_submissions_submitted_at
ON external_submissions(submitted_at DESC);


CREATE TABLE IF NOT EXISTS download_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    problem_id TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL,
    provider_problem_id TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    error TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_download_queue_status
ON download_queue(status, id ASC);


CREATE TABLE IF NOT EXISTS collections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS collection_items (
    collection_id INTEGER NOT NULL,
    problem_id TEXT NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (collection_id, problem_id),
    FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS review_schedule (
    problem_id TEXT PRIMARY KEY,
    repetitions INTEGER NOT NULL DEFAULT 0,
    interval_days INTEGER NOT NULL DEFAULT 3,
    ease_factor REAL NOT NULL DEFAULT 2.5,
    due_at DATETIME NOT NULL,
    last_reviewed_at DATETIME,
    last_quality INTEGER,
    FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_review_due_at
ON review_schedule(due_at ASC);
