# REST API

Current Endpoints

GET /api/problems

Future Endpoints

GET /api/problem/:id

POST /api/bookmark

POST /api/notes

## GET /api/problems

Returns cached problems.

If the cache is empty, problems are fetched from external providers and stored locally.

---

## POST /api/problems/refresh

Refreshes the local cache by downloading the latest problems from all configured providers.

Response

200 OK

{
  "message": "Problem cache refreshed successfully."
}

## GET /api/problems/search?q=<query>

Required query parameter: q

Request

http://localhost:3000/api/problems/search?q=tree

Response

{"id":"2247E","provider":"Codeforces","providerProblemId":"2247E","title":"Build a Tree","difficulty":"Easy","rating":null,"tags":["constructive algorithms","trees"],"statement":"","examples":[],"lastUpdated":"2026-07-20T05:40:11.000Z"}

## GET /api/problems/:id

Returns a single problem by its unique ID.

GET /api/problems/codeforces_4A

{
  "id": "...",
  "provider": "...",
  "title": "...",
  ...
}

{
  "error": "Problem not found."
}

## GET /api/bookmarks   

## POST /api/bookmarks/:id

## DELETE /api/bookmarks/:id
