# DevVault

> A local-first engineering workspace for competitive programmers and software developers.

## Project Status

**Current Version:** v0.1.0-dev

DevVault is currently under active development. The primary goal is to build a modular, offline-first platform that unifies multiple competitive programming platforms into a single desktop workspace.

---

## Features

### Current

- React + TypeScript frontend
- Express backend
- REST API architecture
- Codeforces provider
- Modular provider system
- TypeScript throughout the project

### Planned

- SQLite offline database
- Offline synchronization
- Advanced search
- Bookmarks
- Personal notes
- LeetCode support
- AtCoder support
- GitHub integration
- Electron desktop application
- AI-powered assistant

---

## Architecture

### Frontend

- React
- TypeScript
- Vite

### Backend

- Express
- REST API
- SQLite (planned)

### Data Flow

```
React Frontend
        │
        ▼
 REST API (Express)
        │
        ▼
 Provider Layer
        │
        ▼
Codeforces / Future Providers
```

---

## Project Structure

```
DevVault/
├── backend/
├── docs/
├── public/
├── scripts/
├── src/
├── tests/
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── ROADMAP.md
├── TODO.md
└── VERSION
```

---

## Tech Stack

### Frontend

- React
- TypeScript
- Vite

### Backend

- Express
- Node.js

### Database

- SQLite (planned)

---

## Getting Started

### Clone the repository

```bash
git clone <repository-url>
cd DevVault
```

### Frontend

```bash
npm install
npm run dev
```

### Backend

```bash
cd backend
npm install
npm run dev
```

---

## Documentation

Project documentation is available inside the `docs/` directory.

- Architecture
- API
- Database Design
- Provider System
- Sync Engine
- Coding Guidelines

---

## Roadmap

### v0.1

- Backend API
- Codeforces Provider
- Frontend Integration

### v0.2

- SQLite
- Offline Cache
- Search

### v0.3

- LeetCode
- AtCoder
- GitHub

### v0.4

- Electron Desktop Application

### v1.0

- AI Assistant
- Stable Release

---

## Contributing

Contributions, bug reports and feature suggestions are welcome.

Please read `CONTRIBUTING.md` before submitting changes.

---

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.