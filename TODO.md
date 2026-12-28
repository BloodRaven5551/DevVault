# DevVault TODO

---

# Sprint 1 — Foundation ✅

- [x] Initialize project
- [x] React setup
- [x] Express backend
- [x] Provider architecture
- [x] Codeforces integration
- [x] REST API
- [x] Backend service layer
- [x] SQLite integration
- [x] Repository layer
- [x] Search API
- [x] Offline cache
- [x] Bookmark management
- [x] Workspace manager
- [x] Automatic workspace creation
- [x] Frontend/backend separation
- [x] React Router
- [x] Problem Details page
- [x] Frontend workspace integration

---

# Sprint 2 — Companion Bridge & Workspace ✅

## DevVault Companion

- [x] Standardized `ExtractedProblem` contract
- [x] Structured Codeforces DOM → Markdown + LaTeX extraction
- [x] Support problemset, contest, group, and gym URLs
- [x] Background service worker + popup UI bridge
- [x] Non-destructive `POST /api/problems/import` upsert API
- [x] AtCoder provider using shared `domToMarkdown` helper

## Problem Viewer

- [x] Display full problem statement (Markdown + offline KaTeX)
- [x] Constraints & Note
- [x] Copyable sample Examples
- [x] Input / Output format
- [x] Time & memory limits

## Workspace

- [x] Monaco Editor (`vs-dark`, C++20)
- [x] Load `solution.cpp`
- [x] Auto-save solution + `Ctrl+S`
- [x] Local C++20 sample & custom test runner (`AC` / `WA` / `TLE` / `RE` / `CE`)
- [x] Workspace metadata API
- [x] Remove Playwright / Cheerio scraping leftovers

## Notes & Bookmarks

- [x] Notes API (`PUT /api/workspaces/:id/notes`)
- [x] Auto-saved notes (`notes.json`)
- [x] Bookmark toggle (`☆ Save` / `★ Saved`)
- [x] Distinct `Solved`, `Attempted`, and `Saved` status tracking

## Submission History

- [x] Local submission storage (`submissions.json`)
- [x] Automatic logging on sample runs
- [x] History timeline tab

---

# Sprint 3 — Analytics & Discovery ✅

- [x] Search bar & `All` / `Offline` / `Saved` / `Solved` filters
- [x] Codeforces handle sync via official `user.info` + `user.status` APIs
- [x] Progress & analytics dashboard (`/analytics`)
- [x] Rating distribution, verdict breakdown, 30-day activity strip
- [x] Bayesian-smoothed weak-tag mastery ranking
- [x] Rating-targeted next-problem recommender
- [ ] Collections
- [ ] Pagination & full catalog sync
- [ ] Full-text search (FTS5)

---

# Sprint 4 — Additional Providers & Languages

- [x] Multi-provider architecture verified (Codeforces + AtCoder)
- [ ] LeetCode provider
- [ ] Multi-language local runner (Python / Java)
- [ ] Offline sync conflict resolution
- [ ] Scheduled sync

---

# Future

- [ ] Electron desktop packaging
- [ ] AI explanations, hints & code review
- [ ] Plugin system
- [ ] DevVault CLI
