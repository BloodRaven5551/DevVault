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