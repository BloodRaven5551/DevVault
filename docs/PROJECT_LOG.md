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

## 20 July 2026

### Completed

- Introduced a backend `ProblemService`.
- Added a backend `ProviderManager`.
- Refactored controllers to delegate business logic to the service layer.

### Result

The backend now follows a layered architecture where controllers handle HTTP requests, services contain business logic, and providers communicate with external platforms.

## 20 July 2026

### Completed

- Set up SQLite database infrastructure.
- Added schema initialization.
- Configured automatic database creation during server startup.
- Prepared the project for the repository layer.
- Created ProblemRepository.
- Centralized SQL operations.
- Added async SQLite helper functions.
- Connected ProblemRepository to ProblemService.
- Implemented SQLite cache.
- Added automatic caching of provider data.

## 21 July 2026

### Problem Details API
- Implemented `GET /api/problems/:id`.
- Added controller and route for retrieving a single cached problem.
- Returns 404 if the problem does not exist.

### Bookmark Management

Implemented a complete bookmark management system.

- Added bookmarks table to SQLite.
- Created BookmarkRepository.
- Added BookmarkService.
- Added BookmarkController.
- Added BookmarkRoutes.
- Registered bookmark routes.
- Supports adding, removing, and listing bookmarked problems.

## 23 July 2026

## Workspace System

Implemented the initial workspace management system.

Completed:
- WorkspaceManager
- FileManager integration
- Automatic workspace creation
- Metadata generation
- Problem snapshot generation
- Template file copying

Verified through the GET /api/problems/:id endpoint.

## 25 July 2026

## Frontend Routing & Workspace Integration

### Completed

- Separated frontend into its own Vite application.
- Introduced React Router.
- Created Problem List and Problem Details pages.
- Added dedicated problem API endpoint on the frontend.
- Connected Problem Details page with backend.
- Workspace is now created automatically when opening a problem from the UI.

### Result

The frontend now performs true end-to-end communication with the backend and automatically initializes local workspaces.