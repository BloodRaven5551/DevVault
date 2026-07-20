# DevVault Architecture

## Overview

DevVault follows a client-server architecture.

                  React
                    │
                    ▼
               ProblemService
                    │
                    ▼
                 REST API
                    │
                    ▼
              Express Backend
                    │
                    ▼
               Provider Layer
                    │
                    ▼
                Codeforces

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