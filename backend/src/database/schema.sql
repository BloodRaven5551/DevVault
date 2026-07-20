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