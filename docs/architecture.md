# Architecture Overview — Event Ticket Booking System

## 1. Architectural Philosophy

This project follows an incremental, craftsmanship-driven architecture built around:

- **Strict TypeScript across frontend and backend** (`strict: true`, unused symbol checks, explicit null safety).
- **Clear separation of concerns** (`client/` SPA, `server/` REST API, `docs/` architectural records, `prompts/` AI interaction logs).
- **Testability by design**: Express app construction (`server/src/app.ts`) is decoupled from network/database bootstrapping (`server/src/server.ts`) so HTTP routes can be tested cleanly with Supertest without opening ports.
- **Minimal, maintainable abstractions**: No premature complexity or speculative business logic before a feature phase is approved.

## 2. Monorepo Structure

```text
event-booking-/
├── client/                  # React + TypeScript + Vite + Tailwind CSS SPA
├── server/                  # Node.js + Express + TypeScript + Mongoose REST API
├── docs/                    # Architecture and assessment specification documents
├── prompts/                 # Preserved AI conversation logs & design decisions
├── .env.example             # Environment variable template (no real secrets)
├── .gitignore               # Repository ignore rules
├── package.json             # Root task orchestration scripts
└── README.md                # Setup instructions and My AI Usage log
```

## 3. High-Level System Diagram

```mermaid
flowchart LR
    User["User Browser"] --> Client["React + Vite + Tailwind Client (client/)"]
    Client -->|HTTP / JSON REST API| Server["Express + TypeScript API (server/)"]
    Server -->|Mongoose ODM| Atlas["MongoDB Atlas"]
```

## 4. Current Foundation Components

### Backend (`server/`)

- `src/config/env.ts` — Loads `.env` (from `server/.env` or repo root `.env`) and validates runtime configuration (`NODE_ENV`, `PORT`, `MONGODB_URI`, `CLIENT_URL`).
- `src/config/database.ts` — Encapsulates Mongoose connection lifecycle (`connectDatabase`, `disconnectDatabase`, `getDatabaseStatus`).
- `src/middleware/errorHandler.ts` — Defines `AppError`, `notFoundHandler` (404), and centralized `errorHandler`.
- `src/app.ts` — Configures `helmet`, `cors`, JSON body parsing, `GET /api/health`, and error middleware.
- `src/server.ts` — Connects to MongoDB Atlas, starts the HTTP server, and handles `SIGINT`/`SIGTERM` graceful shutdown.
- `tests/` — Jest + Supertest test suite verifying health check, 404 handling, environment parsing, and database connection guardrails.

### Frontend (`client/`)

- React + TypeScript (`strict: true`) + Vite application shell.
- Tailwind CSS configured via `@tailwindcss/vite`.
- Typed environment helper (`src/config/env.ts`) reading `VITE_API_BASE_URL`.
- Testing configured with React Testing Library + Vitest (`jsdom` + `@testing-library/jest-dom`) as the Vite-native, Jest-compatible runner for ESM and `import.meta.env`.

## 5. Planned Incremental Layers (Upcoming Phases)

As features are approved step by step, the codebase will grow along these clean layer boundaries:

- **Backend**: `models/` (Mongoose schemas) -> `services/` (business rules & atomic booking logic) -> `controllers/` (HTTP request/response translation) -> `routes/` -> `middleware/` (JWT auth & role checks).
- **Frontend**: `services/` (typed API client) -> `context/` or hooks (auth/session state) -> `components/` & `pages/` (focused UI views).

## 6. Security & Configuration Foundations

- Secrets and connection strings are injected strictly via environment variables (never committed).
- `helmet` sets baseline HTTP security headers.
- CORS is restricted to `CLIENT_URL`.
- Passwords and tokens use `bcryptjs` (`10` salt rounds) and `HS256` JWTs verified by `authenticate` and `authorizeRoles`.
- `validateStartupEnv` enforces mandatory `MONGODB_URI` and `JWT_SECRET` eagerly on server startup, and fixed-window in-memory rate limiting (`createRateLimiter`) protects `/api/auth/login` and `/api/auth/register`.

## 7. Booking Data Integrity, Transactions & Limitations

- **Transactional Atomicity Across Collections**: Both ticket booking (`Event` conditional seat decrement + `Booking` document creation) and cancellation (`Booking` conditional `confirmed` -> `cancelled` transition + `Event` conditional upcoming-event seat restoration) execute inside MongoDB multi-document ACID transactions (`mongoose.startSession()` + `session.withTransaction()`).
- **Idempotent Booking Retries**: `POST /api/events/:id/book` accepts an optional `Idempotency-Key` header backed by a partial unique compound index `{ user, event, idempotencyKey }` on `Booking` so retries after transient HTTP/network drops return the committed reservation cleanly without deducting seats twice.
- **Administrative Integrity Guards**: `PUT /api/events/:id` preserves `availableSeats` unless an explicit atomic `seatAdjustment` delta is sent, `POST /api/events/:id/add-seats` rejects past events (`400`), and `DELETE /api/events/:id` rejects deleting events with active `confirmed` bookings (`409`).
- **MongoDB Replica-Set Requirement**: Multi-document ACID transactions require a replica set. This matches the repository's configured **MongoDB Atlas** deployment (`MONGODB_URI=mongodb+srv://...`), and also works with a local `mongod --replSet` instance. Standalone `mongod` servers without replication are rejected explicitly with HTTP `503` rather than silently downgrading to non-atomic compensating writes.
- **Remaining Limitations**:
  - **In-Memory Rate Limiter Scope**: The built-in auth rate limiter tracks buckets per process memory without external storage (suitable for single-instance/demo deployments; multi-instance horizontal scaling would require a shared store such as Redis).
  - **Test Environment Coverage**: Automated tests validate Mongoose schemas and mock Mongoose sessions/models without a live MongoDB replica-set process; real WiredTiger write-conflict retries and replica-set abort recovery rely on MongoDB transaction semantics and should be smoke-tested against a live Atlas cluster prior to submission.
