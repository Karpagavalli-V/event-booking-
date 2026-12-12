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

> **Current Stage**: Phase 0 — **Project Foundation** (Complete pending verification/approval)

1. **Phase 0 — Project Foundation** *(Current)*
   - Monorepo structure (`client/`, `server/`, `docs/`, `prompts/`)
   - Strict TypeScript configuration on client and server
   - Vite + React + Tailwind CSS setup and RTL test setup
   - Express + Mongoose connection configuration + Jest/Supertest setup
   - Root `.gitignore`, `.env.example`, `README.md` (including `My AI Usage`), `docs/`, and `prompts/README.md`
2. **Phase 1 — User Registration & Authentication** *(Awaiting approval)*
   - User model, password hashing (`bcryptjs`), registration endpoint, login endpoint, JWT issuance & auth middleware
   - Frontend registration/login views and auth tests
3. **Phase 2 — Event Management & Discovery** *(Planned)*
   - Event model, creation/listing/detail endpoints, filtering/pagination, UI views and tests
4. **Phase 3 — Ticket Booking & Concurrency Safety** *(Planned)*
   - Atomic seat/ticket reservation to prevent overbooking under concurrent requests, booking history, cancellation rules, UI flows, and integration tests
5. **Phase 4 — Hardening & Polish** *(Planned)*
   - End-to-end validation, error UX polish, documentation review, final verification

## Craftsmanship Standards

- Every feature starts with clear requirements, tests, and clean incremental commits.
- Never commit `.env` files, API keys, or MongoDB credentials.
- Never report unverified or mocked-as-real test results.
- Keep AI prompts, decisions, and reviews documented in `prompts/` and `README.md`.
