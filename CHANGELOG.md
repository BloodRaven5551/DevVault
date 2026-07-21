# Changelog

All notable changes to DevVault will be documented here.

## [Unreleased]

### Changed
- Introduced a backend service layer for problem management.
- Moved business logic out of controllers into `ProblemService`.
- Added `ProviderManager` to the backend for managing external providers.

### Added

- SQLite database infrastructure.
- Automatic database initialization during server startup.
- Initial database schema for programming problems.
- Repository layer for database access.
- Promise-based SQLite helper utilities.
- SQLite-backed caching for programming problems.
- ProblemService now loads cached problems before contacting external providers.
- Manual cache refresh endpoint (`POST /api/problems/refresh`).
- SQLite-backed caching for programming problems.
- Server-side problem search using SQLite.

---

## [0.1.0] - In Progress

### Added
- React + Vite frontend
- Provider abstraction
- Backend server