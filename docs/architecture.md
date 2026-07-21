# DevVault Architecture

## Overview

DevVault follows a client-server architecture.

              React
                │
                ▼
        Frontend Service
                │
                ▼
            REST API
                │
                ▼
         ProblemController
                │
                ▼
          ProblemService
                │
                ├───────────────┐
                ▼               ▼
        ProblemRepository   ProviderManager
                │               │
                ▼               ▼
              SQLite      CodeforcesProvider


              React
                │
                ▼
           Bookmark API
                │
                ▼
         BookmarkController
                │
                ▼
          BookmarkService
                │
                ▼
         BookmarkRepository
                │
                ▼
             SQLite

- ProblemService is responsible for cache population, retrieval, and refresh operations.
- All the search operations are executed by the repository through SQLite.

Frontend:
- React
- TypeScript
- Vite

Backend:
- Express
- SQLite
- REST API

The frontend is provider-agnostic.
All provider logic resides in the backend.

### Backend Architecture

The backend follows a layered architecture:

- Controllers handle HTTP requests and responses.
- Services contain business logic.
- ProviderManager coordinates external providers.
- Providers communicate with external APIs.

This separation keeps controllers lightweight and makes future features such as SQLite caching, search, and multi-provider support easier to implement.