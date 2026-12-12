# Assessment Requirements & Incremental Roadmap

## Project Goal

Build an **Event Ticket Booking System** demonstrating Incubyte Software Craftsperson practices: clean architecture, strict typing, automated tests (TDD mindset), thoughtful edge-case handling, clean Git hygiene, and transparent AI usage documentation.

## Technology Stack

- **Frontend**: React, TypeScript (strict mode), Vite, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript (strict mode)
- **Database**: MongoDB Atlas with Mongoose
- **Security**: JWT (`jsonwebtoken`) + `bcryptjs`
- **Testing**: Jest + Supertest (backend), React Testing Library (frontend)

## Incremental Delivery Plan

> **Current Stage**: Phase 7 — **Future Improvements & Hardening Complete** (All core and polish features implemented and verified with unit/API tests; live MongoDB Atlas and browser runtime verification remain outside the offline sandbox)

1. **Phase 0 — Project Foundation** *(Complete · `8754db7`)*
   - Monorepo structure (`client/`, `server/`, `docs/`, `prompts/`)
   - Strict TypeScript configuration on client and server
   - Vite + React + Tailwind CSS setup and Vitest + RTL test harness
   - Express + Mongoose connection configuration + Jest/Supertest harness
   - Root `.gitignore`, `.env.example`, `README.md`, `docs/`, and `prompts/README.md`
2. **Phase 1 — User Registration** *(Complete · `bf3a6fa`)*
   - User schema, `bcryptjs` password hashing, email normalization, duplicate handling (`409`), forced `role: 'user'`, `POST /api/auth/register`, accessible React registration form and tests
3. **Phase 2 — User Login & JWT Authentication** *(Complete · `177e6aa`)*
   - `POST /api/auth/login` with generic `401` errors, mandatory `JWT_SECRET` + `JWT_EXPIRES_IN`, `HS256` JWT signing/verification middleware (`authenticate`, `authorizeRoles`), `GET /api/auth/me`, React `LoginForm` and auth tests
4. **Phase 3 — Event Management & Discovery** *(Complete · `4256589`)*
   - Event model (`unique` `eventCode`, UTC-consistent dates, price/seat constraints), admin CRUD + `POST /api/events/:id/add-seats`, public upcoming listing & search filters, responsive `EventDiscovery` UI and tests
5. **Phase 4 — Ticket Booking & Cancellation** *(Complete · `9c0242d`)*
   - `Booking` model (`confirmed` / `cancelled`, price snapshot at booking), `POST /api/events/:id/book`, `GET /api/bookings/me`, `POST /api/bookings/:id/cancel`
   - Upgraded to MongoDB multi-document ACID transactions (`mongoose.startSession()` + `session.withTransaction()`) with explicit HTTP `503` replica-set error handling, `MyBookings` UI, and architecture limitation documentation
6. **Phase 5 — Final Integration & Quality Review** *(Complete — Read-Only Audit)*
   - Full repository audit against assessment requirements, security, SOLID/maintainability, test coverage, and documentation drift
7. **Phase 6 — P0/P1 Quality Hardening** *(Complete · `60d277a`)*
   - Protected `availableSeats` from silent overwrites during `PUT /api/events/:id` metadata updates (supporting explicit atomic `seatAdjustment` deltas and preserving `POST /api/events/:id/add-seats`)
   - Added centralized malformed JSON `400` error handling without leaking parser/stack internals
   - Added out-of-band initial admin bootstrap CLI (`server/src/scripts/seedAdmin.ts` / `adminBootstrapService.ts`) using environment variables and regression tests proving ordinary users cannot escalate privileges
   - Expanded frontend validation and edge-case tests (`EventForm.test.tsx`, past-event & booking failure tests on `EventCard`) and corrected documentation drift
8. **Phase 7 — Future Improvements & Polish** *(Complete)*
   - Added `Idempotency-Key` support on `POST /api/events/:id/book` (partial unique compound index + duplicate-key replay handling)
   - Added eager `MONGODB_URI` & `JWT_SECRET` startup validation (`validateStartupEnv`) and zero-dependency auth route rate limiting (`createRateLimiter`)
   - Prevented adding seats to past events (`400`) and deleting events with active confirmed bookings (`409`)
   - Consolidated frontend API client (`apiClient.ts` with `ApiHttpError` & automatic `401` session-expiry handling) and `TextInputField`, persisted sessions safely in `sessionStorage`, added 2-step inline delete confirmation, clearer `MyBookings` disabled labels, live expiry intervals, and client-side filter range validation

## Craftsmanship Standards

- Every feature starts with clear requirements, tests, and clean incremental commits.
- Never commit `.env` files, API keys, or MongoDB credentials.
- Never report unverified or mocked-as-real test results.
- Keep AI prompts, decisions, and reviews documented in `prompts/` and `README.md`.
