# DevVault

> A local-first engineering workspace for competitive programmers and software developers.

## Project Status

**Current Version:** v0.1.0-dev

DevVault is an offline-first workspace that brings multiple competitive programming platforms into a unified local development environment. It provides automatic workspace management, local caching, and a modular architecture designed for future AI-assisted development.

---

## Current Features

### Frontend

- React + TypeScript
- Vite
- React Router
- Problem browser
- Problem Details page
- Automatic backend integration

### Backend

- Express REST API
- SQLite database
- Repository pattern
- Service layer
- Provider architecture
- Workspace management
- Automatic workspace creation

### Supported Providers

- ✅ Codeforces
- 🚧 LeetCode (planned)
- 🚧 AtCoder (planned)

---

## Planned Features

- Monaco Editor
- Personal notes
- Collections
- Submission history
- Offline synchronization
- AI insights
- GitHub integration
- Electron desktop application

---

# Architecture

## Frontend

- React
- TypeScript
- Vite
- React Router

## Backend

- Express
- SQLite
- Repository Pattern
- Service Layer

---

## High-Level Architecture

```
                Frontend (React)

                        │
                        ▼

                REST API (Express)

        ┌───────────────┴───────────────┐
        ▼                               ▼

 Problem Service                Bookmark Service
        │                               │
        ▼                               ▼

 Problem Repository          Bookmark Repository
        │
        ▼

      SQLite Database
        │
        ▼

  Provider Manager
        │
        ▼

   Codeforces Provider
```

---

## Workspace Flow

```
Problem List
      │
      ▼
Problem Details
      │
      ▼
GET /api/problems/:id
      │
      ▼
WorkspaceManager
      │
      ▼
backend/workspace/
```

---

# Project Structure

```
DevVault/
│
├── backend/
│   ├── src/
│   └── workspace/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── docs/
│
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── ROADMAP.md
├── TODO.md
└── VERSION
```

---

# Tech Stack

### Frontend

- React
- TypeScript
- Vite
- React Router

### Backend

- Express
- SQLite
- Node.js

---

# Getting Started

## Clone

```bash
git clone <repository-url>
cd DevVault
```

## Backend

```bash
cd backend
npm install
npm run dev
```

Runs on:

```
http://localhost:3000
```

---

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on:

```
http://localhost:5173
```

---

# Current Development Progress

- ✅ Backend API
- ✅ SQLite integration
- ✅ Repository layer
- ✅ Search API
- ✅ Bookmark system
- ✅ Workspace manager
- ✅ Automatic workspace creation
- ✅ React Router
- ✅ Problem Details page
- ✅ Frontend ↔ Backend integration

---

# Documentation

Documentation is available in the `docs/` directory.

- Architecture
- Database
- Provider System
- Sync Engine
- Roadmap

---

# Roadmap

## v0.1

- Backend
- Frontend
- Routing
- Workspace System

## v0.2

- Monaco Editor
- Problem Statement
- Notes
- Submission History

## v0.3

- Collections
- Offline Sync
- Multi-provider Support

## v0.4

- Electron Desktop Application

## v1.0

- AI Assistant
- Stable Release

---

# License

This project is licensed under the MIT License.