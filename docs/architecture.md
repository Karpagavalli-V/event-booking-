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
- Passwords and tokens will use `bcryptjs` and `jsonwebtoken` when User Registration and Authentication are implemented in the next phase.
