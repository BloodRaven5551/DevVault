# Project Log

## 19 July 2026

### Completed

- Created backend
- Added Express
- Added REST API
- Connected Codeforces provider
- Fixed TypeScript configuration

### Next

- Frontend should consume backend API
- SQLite integration

## 20 July 2026

### Completed

- Migrated frontend from direct provider access to backend REST API.
- Introduced frontend API client.
- Removed provider architecture from the frontend.
- Added loading and error states to the UI.

### Result

The frontend is now completely decoupled from external providers. All external communication flows through the backend.