# Database

## Database Engine

SQLite

## Database Location

backend/database/devvault.db

## Purpose

The database stores local application data to support:

- Offline access
- Fast search
- Local caching
- Bookmarks
- Notes
- Future synchronization

## Initial Structure

The first implementation focuses on storing programming problems.

Additional tables will be introduced as new features are implemented.

Automatic initialization on startup

## Repository Layer

All SQL operations are centralized in repositories.

Repositories abstract the underlying database engine from the service layer, allowing future changes to the storage implementation without affecting business logic.

## Cache Flow

Request
    │
    ▼
ProblemService
    │
    ├── Cached? ── Yes ─► SQLite
    │
    └── No
          │
          ▼
  Codeforces Provider
          │
          ▼
      Save to SQLite
          │
          ▼
      Return Results

## bookmarks
---------
problem_id
created_at

- It references problems.id