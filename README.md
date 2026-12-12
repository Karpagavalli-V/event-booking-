# Event Ticket Booking System

Incubyte Software Craftsperson Apprenticeship assessment project — built incrementally with clean architecture, strict TypeScript, automated testing, and transparent AI collaboration.

## Tech Stack

- **Frontend**: React, TypeScript (strict mode), Vite, Tailwind CSS, React Testing Library + Vitest
- **Backend**: Node.js, Express, TypeScript (strict mode), Mongoose (MongoDB Atlas), `bcryptjs`, `jsonwebtoken`
- **Testing**: Jest + Supertest (backend), React Testing Library (frontend)

## Project Structure

```text
event-booking-/
├── client/                  # React + TypeScript + Vite + Tailwind CSS frontend
├── server/                  # Node.js + Express + TypeScript + Mongoose backend
├── docs/                    # Architecture and assessment documentation
│   ├── architecture.md
│   └── assessment-requirements.md
├── prompts/                 # AI conversation and decision preservation logs
│   └── README.md
├── .env.example             # Environment variable template
├── .gitignore
├── package.json             # Root convenience scripts
└── README.md
```

## Prerequisites

- Node.js v20+ (verified on v22.x)
- npm v10+
- A MongoDB Atlas cluster connection string (`MONGODB_URI=mongodb+srv://...`) or a local replica-set-enabled MongoDB instance (`mongod --replSet`) — required when running the backend server and required by multi-document ACID transactions during ticket booking and cancellation (standalone `mongod` instances without replication return HTTP `503`)

## Environment Setup

1. Copy `.env.example` to `.env` at the repository root (or inside `server/.env`):

   ```bash
   cp .env.example .env
   ```

2. Update `MONGODB_URI` with your MongoDB Atlas replica-set URI and set a strong `JWT_SECRET` (required for signing and verifying authentication JWTs).

## Initial Admin Bootstrap (Out-of-Band)

Public registration (`POST /api/auth/register`) strictly enforces `role: 'user'` and never accepts elevated roles from HTTP clients. To create the **first** administrator account securely against your MongoDB database without hardcoding credentials:

1. Temporarily provide admin credentials in `.env` or inline environment variables (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, with password length 8–128 characters).
2. Run the idempotent admin bootstrap script:

   ```bash
   npm --prefix server run seed:admin
   ```

3. Remove `ADMIN_PASSWORD` / `ADMIN_*` from your environment after seeding. Re-running the script safely skips creation once any admin user exists and refuses to escalate existing non-admin accounts.

## Event Editing & Seat Protection

- `PUT /api/events/:id` updates event metadata (`eventCode`, `name`, `venue`, `category`, `dateTime`, `price`) without silently overwriting `availableSeats` if bookings occur concurrently.
- To adjust capacity after creation, use `POST /api/events/:id/add-seats` (`{ "seats": 50 }`) or pass an explicit atomic `seatAdjustment` whole-number delta on `PUT /api/events/:id`.

## Installation

Install dependencies for both workspaces:

```bash
npm --prefix server install
npm --prefix client install
```

## Running Locally

Start the backend API (from repo root):

```bash
npm run dev:server
```

Start the frontend dev server (from repo root):

```bash
npm run dev:client
```

Default local URLs:
- Frontend: `http://localhost:5173`
- Backend health check: `http://localhost:5000/api/health`

## Verification Commands

Run all checks from the repository root:

```bash
npm run typecheck
npm run test
npm run build
npm run lint:client
```

Or run per workspace:

```bash
# Backend
npm --prefix server run typecheck
npm --prefix server test
npm --prefix server run build

# Frontend
npm --prefix client run typecheck
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build
```

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Assessment Requirements & Roadmap](docs/assessment-requirements.md)
- [AI Prompt Preservation Guide](prompts/README.md)

---

## My AI Usage

I used **Antigravity** as a human-in-the-loop coding and architectural assistant across all phases of the project, retaining decision authority, code review, security inspection, and final Git control.

### How AI Was Used Across Phases (0–7)
- **Phase 0 (Foundation)**: Assisted in designing the monorepo layout (`client/`, `server/`, `docs/`, `prompts/`), strict TypeScript configs, Express/Mongoose/Tailwind setup, test harnesses, and prompt-preservation guidelines.
- **Phases 1–2 (Registration, Login & JWT)**: Guided TDD implementation of user validation, `bcryptjs` hashing, `role: 'user'` enforcement, generic `401` login responses, `HS256` JWT issuance/verification (enforcing mandatory `JWT_SECRET` and `exp` claims), and accessible `RegisterForm`/`LoginForm` UIs.
- **Phase 3 (Event Management & Discovery)**: Supported strict TDD for admin RBAC CRUD routes, unique `eventCode` `409` handling, UTC-consistent date/price filtering, atomic `add-seats`, and responsive `EventDiscovery` cards/filters.
- **Phase 4 (Ticket Booking, Cancellation & Consistency Review)**: Implemented `Booking` modeling, concurrent conditional booking/cancellation APIs, `MyBookings` UI, and upgraded cross-collection writes from compensating rollback to MongoDB multi-document ACID transactions (`mongoose.startSession()` + `session.withTransaction()`), explicitly documenting the replica-set requirement and remaining distributed limitations.
- **Phases 5–6 (Audit & P0/P1 Hardening)**: Conducted a structured read-only integration audit and applied TDD fixes for `PUT /api/events/:id` seat protection (`seatAdjustment`), malformed JSON `400` responses, secure out-of-band `seed:admin` bootstrapping, missing edge-case tests, and documentation alignment.
- **Phase 7 (Future Improvements & Polish)**: Added `Idempotency-Key` booking replay protection, eager startup env validation (`validateStartupEnv`), in-memory auth rate limiting, past-event `add-seats` and active-booking delete guards, DRY frontend `apiClient.ts` / `TextInputField` cleanup, `sessionStorage` + auto `401` expiry sign-out, 2-step delete confirmation, clearer `MyBookings` disabled labels, and client-side filter range checks.

### How I Verified & Controlled Output
- Directed strict **Red → Green → Refactor** execution and reviewed diffs before running `npm run typecheck`, `npm run lint:client`, `npm run build`, and `npm test` after changes.
- Preserved complete, unedited AI session transcripts in [`prompts/`](prompts/README.md) and applied `Co-authored-by: Antigravity <AI@users.noreply.github.com>` attribution on AI-assisted commits.
- Audited for leaked credentials and verified honest scope reporting: automated suites pass against Mongoose schemas and mocked database/API layers in this environment, whereas live MongoDB Atlas deployment and multi-viewport browser testing require running against a real Atlas cluster and browser locally.
