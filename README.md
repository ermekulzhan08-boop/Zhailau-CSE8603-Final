# Zhailau — Almaty travel planner

**CSE8603 Web Application Development — final project**  
Author: Ermek Ulzhan

## 1. Project goal and features

Zhailau helps users discover places in Almaty, plan trips based on estimated budgets and time, save favorite places and itineraries, and share place reviews in a classroom-only community. The existing bilingual cream, olive and terracotta interface, interactive map, and travel planner are retained. The rule-based planner works without an AI key; external AI is optional. Place estimates are not verified live prices or travel advice. Use fictional test accounts and place photos without faces or personal details.

## 2. Technology stack and architecture

- Frontend: React, TypeScript, Expo Router / React Native Web, exported as a single-page web app (HTML/CSS/JS), calling REST endpoints through `fetch` in `lib/api.ts`. Confirm the Expo Web SPA alternative with the instructor.
- Backend: Node.js 22 and Express, JSON REST routes under `/api`, CORS allowlist, request validation, error middleware.
- Database: PostgreSQL, `pg` parameterized queries; schema and seed in `server/db`.
- Authentication: bcrypt password hashes, random bearer session tokens (only SHA-256 token hashes stored on the server); seven-day expiration, logout revocation, ownership checks.
- Data flow: React screen → `lib/api.ts` → Express routes → controller → `pg` → PostgreSQL → JSON → React state.

```text
app/                     Expo Router screens
components/              UI and maps
lib/api.ts               HTTP client
lib/session.tsx          Authentication state
lib/saved.tsx            Favorites and plans state via API
server/index.mjs         Express and middleware
server/routes/           REST routes
server/controllers/      Authentication and post operations
server/middleware/       Authorization, validation and errors
server/db/               Pool, schema, seed and initialization
server/smoke.test.mjs    Integration tests
```

Relations: `users 1:N sessions`, `users 1:N posts`, `posts 1:N comments`, `posts N:M users` via `likes`, `users 1:N saved_items`, `posts 1:N reports`. Primary/foreign keys, unique email and check constraints are enforced in PostgreSQL. Saved places/plans keep the existing frontend data shape in JSONB linked to their owner by a foreign key.

## 3. Setup and run (Windows PowerShell)

Install Node.js 22, npm and PostgreSQL. Either create a database named `zhailau` in pgAdmin, use an existing hosted PostgreSQL database, or use Docker Desktop with `compose.yaml` (optional). Keep `.env` private. From project root:

```powershell
npm install
npm run install:server
Copy-Item .env.example .env
```

Edit `.env` and enter your own real database URL, e.g. the format `postgresql://USER:PASSWORD@localhost:5432/zhailau`. URL-encode special characters in the password. Set `PORT=8787`, `HOST=127.0.0.1`, `EXPO_PUBLIC_API_URL=http://localhost:8787/api` and `CORS_ORIGINS=http://localhost:8081,http://127.0.0.1:8081`. Leave `OPENAI_API_KEY` and `OPENAI_MODEL` blank unless you already have a server-side key and a supported model. For Docker, also set a private `POSTGRES_PASSWORD` matching the URL's password and run `docker compose up -d db`.

```powershell
npm run db:init
npm run server
```

In a second PowerShell terminal at the project root:

```powershell
npm run web
```

Open the local URL printed by Expo (usually `http://localhost:8081`). If Expo chooses a different port, add that origin to `CORS_ORIGINS` and restart the backend. Check `http://localhost:8787/api/health`. Register a **new fictional test account**, because old browser-local demo accounts are not migrated. No real personal data is necessary. For the defense, after initial setup, the two commands are `npm run server` and `npm run web` (with PostgreSQL already running).

For a single-server web build, from root set `$env:EXPO_PUBLIC_API_URL='/api'`, then `npm run build:web` and `npm run server`; Express serves `dist/` and `/api` on port 8787. For a hosted server use a hosted PostgreSQL database, set host to `0.0.0.0`, keep secrets in server environment variables, use HTTPS and configure only trusted CORS origins. Do not use the old static Netlify demo for the exam.

## 4. REST API reference

| Method | Path | Auth | Description / success code |
|---|---|---|---|
| GET | /api/health | No | Database health, AI availability — 200 |
| POST | /api/auth/register | No | Create user and session — 201 |
| POST | /api/auth/login | No | Login — 200 |
| GET | /api/auth/me | Yes | Current user — 200 |
| POST | /api/auth/logout | Yes | Revoke current session — 200 |
| GET | /api/posts?place=medeu | Yes | List posts (filter optional) — 200 |
| POST | /api/posts | Yes | Create post — 201 |
| PATCH | /api/posts/:id | Yes, owner | Edit post text — 200 |
| DELETE | /api/posts/:id | Yes, owner | Delete post — 204 |
| GET | /api/posts/:id/photo?format=json | Yes | Read JPEG — 200 |
| POST | /api/posts/:id/like | Yes | Toggle like — 200 |
| POST | /api/posts/:id/comment | Yes | Add comment — 201 |
| POST | /api/posts/:id/report | Yes | Hide reported content — 200 |
| GET | /api/saved | Yes | Favorites and saved routes — 200 |
| PUT | /api/saved/:kind/:id | Yes | Upsert favorite or plan — 200 |
| DELETE | /api/saved/:kind/:id | Yes | Delete saved item — 204 |
| POST | /api/ai | Yes | Optional itinerary selection — 200 |

`kind` is `favorites` or `plans`. Protected requests use `Authorization: Bearer TOKEN`. Example create body: `{"text":"A nice park","placeId":"medeu","placeName":"Medeu"}`. Example update: `{"text":"Updated review"}`. Error shape: `{"error":"message"}`. 400 = invalid input, 401 = missing/invalid session, 403 = ownership/CORS, 404 = missing resource, 409 = duplicate, 429 = rate limit, 503 = AI not configured. 204 has no body. Password hashes are never returned.

## 5. Screenshots and demo link

**Pending actual local run:** replace this section with 2–3 genuine screenshots (home/map, community CRUD, PostgreSQL or saved routes). Do not claim that a screenshot or live deployment exists until verified. Add live URL if deploying the full-stack version. A local demonstration is permitted by the criteria.

## Testing and defense

After database initialization, run `npm test` (starts its own API on port 18877, creates and cleans up unique synthetic accounts). `npm run typecheck` checks the frontend. `npm run lint` runs Expo lint. Tests cover real PostgreSQL persistence, registration, login, validation, unauthorized and forbidden requests, duplicate emails, create/read/update/delete, likes/comments, saved items and logout. Import `Zhailau.postman_collection.json` in Postman, then run requests in order; registration captures the token and create captures the post ID. Change the test email on repeated runs. Evidence must be captured from an actual run.

Publish a public GitHub repository only after checking `.gitignore` and `.env.example`; never upload `.env`, real personal data, private DB dumps, `node_modules` or tokens. Make real commits for changes as you review and test the work; don't fabricate commit history. Confirm instructor approval of topic and web stack. See `DEFENSE_RU.md` for the presentation plan.
