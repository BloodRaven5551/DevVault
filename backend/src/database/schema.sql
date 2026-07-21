CREATE TABLE IF NOT EXISTS problems (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    provider_problem_id TEXT NOT NULL,

    title TEXT NOT NULL,
    difficulty TEXT,
    rating INTEGER,

    tags TEXT,
    statement TEXT,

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