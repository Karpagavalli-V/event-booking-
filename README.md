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

- `PUT /api/events/:id` updates event metadata (`eventCode`, `name`, `venue`, optional `city`, `category`, optional `description`, `dateTime`, `price`, optional `isFeatured`, optional `isTrending`) without silently overwriting `availableSeats` if bookings occur concurrently.
- To adjust capacity after creation, use `POST /api/events/:id/add-seats` (`{ "seats": 50 }`) or pass an explicit atomic `seatAdjustment` whole-number delta on `PUT /api/events/:id`.

## Development Event Seeding

To populate the Discover Events marketplace with **18 synthetic upcoming events** across 9 categories (`Technology`, `Music`, `Conferences`, `Workshops`, `Entertainment`, `Sports`, `Startups`, `Business`, `Education`) and 6 Indian cities (`Chennai`, `Bengaluru`, `Coimbatore`, `Hyderabad`, `Mumbai`, `Delhi`):

```bash
npm --prefix server run seed:events
```

- **Safe & Idempotent**: Implemented in `server/src/services/demoSeedService.ts` and `server/src/scripts/seedEvents.ts`, it queries existing `eventCode` values and inserts only missing demo events (`isFeatured` and `isTrending` mark curated showcase items cleanly without fake attendance metrics). Existing events, available seat counts, user accounts, and bookings are never modified or deleted.

## Frontend Routes

Client navigation uses browser History API path synchronization (`client/src/utils/navigation.ts`) without external routing libraries:

| Route | View | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | StagePass Landing Page (`LandingPage`) | Public (logged out & logged in) | Hero banner with subtle parallax layer, staggered headline, asymmetric 5-category showcase, live upcoming highlights (`GET /api/events`) on `TiltCard` ticket-stub cards, `Why StagePass` benefits, 3-step `How It Works` guide, closing CTA, and footer |
| `/events` | Event Discovery Marketplace (`EventDiscovery`) | Public (logged out & logged in) | Hero search with genuine-data `AnimatedCounter` KPIs, Featured Spotlight, interactive horizontal `Trending Events` carousel (`EventCarousel`), Explore by Category (6 cards) & Explore by City (`Chennai`, `Bengaluru`, `Coimbatore`, `Hyderabad`, `Mumbai`, `Delhi`), keyword/category/city/date/price filters, `Sort By` (`date_asc`, `price_asc`, `price_desc`), Load More pagination (`6` per page), and interactive `EventDetailModal` (`Overview` / `Schedule & Policy` tabs + full-width `DigitalTicketPass` confirmation with validated QR) |
| `/bookings` | My Bookings (`MyBookings`) | Authenticated users | Booking history filtered by `All` / `Confirmed` / `Cancelled`, price snapshots, `View Digital Pass` modal displaying `DigitalTicketPass` with verified booking QR, and two-step pre-event cancellation confirmation |
| `/admin` | Admin Studio (`AdminDashboard`) | Admin only (`role: 'admin'`) | Inventory KPIs with `AnimatedCounter`, event creation/editing (`availableSeats` protected with optional `seatAdjustment`), inline `Add Seats`, and two-step deletion |
| `/auth` | Account Access (`AuthView`) | Logged-out visitors | Tabbed `Sign In` / `Register` experience with smooth panel transitions, `sessionStorage` persistence, and post-login return redirection |

## REST API Reference

All JSON API responses follow `{ success: boolean, message?: string, data?: ... }`. Protected endpoints expect `Authorization: Bearer <token>`.

### Health & Auth

| Method | Path | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service status, MongoDB readiness state, and ISO timestamp (`200`) |
| `POST` | `/api/auth/register` | Public *(rate-limited)* | Registers a new account (`name`, `email`, `password`; enforces `role: 'user'`, hashes password with `bcryptjs`, returns `201`) |
| `POST` | `/api/auth/login` | Public *(rate-limited)* | Verifies credentials and returns signed `HS256` JWT + safe user details (`200`), or generic `401` error |
| `GET` | `/api/auth/me` | Authenticated | Returns verified current user profile (`200`, `401` on missing/invalid/expired JWT) |

*(In non-test environments, `POST /api/auth/register` and `POST /api/auth/login` are rate-limited to `25` requests per `15` minutes per IP.)*

### Events & Discovery

| Method | Path | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/events` | Public | Lists upcoming events (`dateTime > now`), sorted ascending by date/time (`200`) |
| `GET` | `/api/events/search` | Public | Filters upcoming events by `q`, `name`, `venue`, `city`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, and sorts via `sort` (`date_asc` default, `price_asc`, `price_desc`; `200`, `400` on invalid filters/ranges/sort) |
| `POST` | `/api/events` | Admin only | Creates event with unique `eventCode`, `name`, `venue`, `category`, future `dateTime`, `price`, `availableSeats`, and optional `city`, `description`, `isFeatured`, `isTrending` (`201`; `409` on duplicate `eventCode`) |
| `PUT` | `/api/events/:id` | Admin only | Updates event metadata (including optional `city`, `description`, `isFeatured`, `isTrending`) while protecting `availableSeats` unless an explicit whole-number `seatAdjustment` delta is provided (`200`; `409` on duplicate `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin only | Deletes event (`200`; blocked with `409` if active `confirmed` bookings exist) |
| `POST` | `/api/events/:id/add-seats` | Admin only | Atomically adds `{ "seats": <positive whole number> }` to upcoming events (`200`; `400` for past events or invalid seat counts) |

### Bookings & Cancellation

| Method | Path | Access | Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/events/:id/book` | Authenticated | Books whole-number `{ "tickets": <integer> }` for upcoming events inside a MongoDB transaction; captures ticket price snapshot; supports optional `Idempotency-Key` header (`201` created, `200` idempotent replay, `409` insufficient seats, `503` if MongoDB lacks replica-set support) |
| `GET` | `/api/bookings/me` | Authenticated | Returns only the current user's bookings with populated event summary fields (`200`) |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | Cancels an upcoming `confirmed` booking and restores seats once inside a MongoDB transaction (`200`; `403` non-owner, `400` after event start, `409` already cancelled) |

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

### How AI Was Used Across Phases (0–16)
- **Phase 0 (Foundation)**: Assisted in designing the monorepo layout (`client/`, `server/`, `docs/`, `prompts/`), strict TypeScript configs, Express/Mongoose/Tailwind setup, test harnesses, and prompt-preservation guidelines.
- **Phases 1–2 (Registration, Login & JWT)**: Guided TDD implementation of user validation, `bcryptjs` hashing, `role: 'user'` enforcement, generic `401` login responses, `HS256` JWT issuance/verification (enforcing mandatory `JWT_SECRET` and `exp` claims), and accessible `RegisterForm`/`LoginForm` UIs.
- **Phase 3 (Event Management & Discovery)**: Supported strict TDD for admin RBAC CRUD routes, unique `eventCode` `409` handling, UTC-consistent date/price filtering, atomic `add-seats`, and responsive `EventDiscovery` cards/filters.
- **Phase 4 (Ticket Booking, Cancellation & Consistency Review)**: Implemented `Booking` modeling, concurrent conditional booking/cancellation APIs, `MyBookings` UI, and upgraded cross-collection writes from compensating rollback to MongoDB multi-document ACID transactions (`mongoose.startSession()` + `session.withTransaction()`), explicitly documenting the replica-set requirement and remaining distributed limitations.
- **Phases 5–6 (Audit & P0/P1 Hardening)**: Conducted a structured read-only integration audit and applied TDD fixes for `PUT /api/events/:id` seat protection (`seatAdjustment`), malformed JSON `400` responses, secure out-of-band `seed:admin` bootstrapping, missing edge-case tests, and documentation alignment.
- **Phase 7 (Future Improvements & Polish)**: Added `Idempotency-Key` booking replay protection, eager startup env validation (`validateStartupEnv`), in-memory auth rate limiting, past-event `add-seats` and active-booking delete guards, DRY frontend `apiClient.ts` / `TextInputField` cleanup, `sessionStorage` + auto `401` expiry sign-out, 2-step delete confirmation, clearer `MyBookings` disabled labels, and client-side filter range checks.
- **Phase 8 (Frontend UI/UX Redesign)**: Assisted in designing and implementing the dark obsidian StagePass design system (`client/src/components/ui/`), accessible `Modal` / `ConfirmModal` / `ToastBanner`, `EventDetailModal`, `AuthView`, redesigned `MyBookings` passes, `AdminDashboard`, and updated React Testing Library suites without adding runtime dependencies or modifying backend contracts.
- **Phase 9 (Dedicated Marketing Landing Page)**: Assisted in separating `/` (`LandingPage`) from `/events` (`EventDiscovery`) via History API path synchronization (`navigation.ts`), generating bespoke local photography assets (`client/src/assets/*.jpg`), building asymmetric category links, live featured events, value propositions, 3-step guide, `Footer`, and responsive mobile drawer (`Navbar`).
- **Phase 10 (Landing Page Visual Refinement)**: Assisted in refining above-the-fold hero spacing, asymmetric 12-column category mosaic sizing, ticket-stub event card dividers, numbered `Why StagePass` benefits, connected `01–03` workflow steps, reduced-motion CSS reveals, copyright footer links, and component test assertions.
- **Phase 11 (Test Isolation & Final Documentation)**: Diagnosed and isolated `env.mongodbUri` in `server/tests/config.test.ts` (keeping production `database.ts` untouched), verified full-stack tests/builds, and expanded `README.md` API/route references and `docs/` architecture and roadmap records.
- **Phase 12 (Discover Events Marketplace & Safe Demo Seeding)**: Extended the backend `Event` schema with optional `city`, `description`, `isFeatured`, and `isTrending` fields, added `city` filtering and `sort` (`date_asc`, `price_asc`, `price_desc`) to `/api/events/search`, built the idempotent `seed:events` CLI inserting 18 synthetic upcoming events across 9 categories and 6 Indian cities, generated category imagery (`category-sports.jpg`, `category-startups.jpg`), and upgraded `EventDiscovery` with Explore by Category/City, Featured Spotlight, Curated Demo Picks, Load More pagination, sorting controls, and automated tests.
- **Phase 13 (Cinematic Motion & Interaction Upgrade)**: Built a zero-dependency GPU-accelerated StagePass motion system (`client/src/utils/motion.ts`, `client/src/components/ui/MotionPrimitives.tsx`, and `client/src/index.css`) featuring page transitions (`PageTransition`), scroll reveals (`ScrollReveal`), word-by-word `StaggeredHeadline` with preserved `aria-label` accessibility, shimmer/reveal animations across views, full `prefers-reduced-motion` compliance, and unit tests.
- **Phase 14 (Immersive Motion, Carousel, Digital Pass & Optional Sound)**: Extended `MotionPrimitives` with desktop-only 3D tilt cards (`TiltCard`), subtle cursor spotlight (`CursorSpotlight`), scroll progress bar (`ScrollProgressIndicator`), `ParallaxHeroLayer`, `AnimatedCounter` (strictly for real metrics), `SectionSeparator`, magnetic primary CTAs (`Button`), horizontal `EventCarousel`, interactive `Overview` / `Schedule & Policy` modal tabs, ISO/IEC 18004 Byte-mode QR generator (`client/src/utils/qrCode.ts` + `TicketQrCode.tsx` validated strictly for genuine booking references), `DigitalTicketPass` in `EventDetailModal` & `MyBookings`, and an optional off-by-default Web Audio sound toggle (`client/src/utils/sound.ts`).
- **Phase 15 (Visual & Functional Quality Audit)**: Audited all pages, animations, accessibility, and QR encoding; fixed `AnimatedCounter` under React `<StrictMode>`, `ParallaxHeroLayer` vertical scale bleed, `getPreferredScrollBehavior()` for reduced-motion JS scrolling, and 4-module QR quiet zones, adding `<StrictMode>` counter and round-trip Version 1–4 QR decoding regression tests.
- **Phase 16 (Digital Ticket Pass Overlap & Responsive Layout Fix)**: Rebuilt `DigitalTicketPass` as a two-compartment responsive grid (`sm:grid-cols-[minmax(0,1fr)_184px]` on desktop/tablet and single-column stacked QR stub on mobile), moved confirmation passes in `EventDetailModal` to a full-width `md:col-span-12` span inside a compact `max-w-2xl` modal, added header clearance above `DigitalTicketPass` inside `MyBookings`'s `max-w-xl` pass modal, and added regression tests for non-overlapping compartments and long reference wrapping (`tabular-nums`, `break-all`).

### How I Verified & Controlled Output
- Directed execution across Phases 0–16 and inspected diffs before running `npm test`, `npm run typecheck`, `npm run lint:client`, `npm run build`, and `git diff --check` after edits (`152` automated tests total: `79` backend Jest/Supertest + `73` frontend Vitest/React Testing Library).
- Executed `npm --prefix server run seed:events` twice against MongoDB Atlas (`inserted 18` cleanly on run 1; `skipped 18` idempotently on run 2).
- Preserved verbatim AI session transcripts for Phases 0–16 (`01-project-foundation.md` through `11-audits-ticket-fix-and-submission-docs.md`) in [`prompts/`](prompts/README.md), exported directly from the raw session logs with sensitive Atlas hostnames redacted as `<cluster-url>`. Applied `Co-authored-by: Antigravity <AI@users.noreply.github.com>` attribution on AI-assisted commits (`c13f6b4` omitted the trailer before history lock).
- Reported scope honestly: all `152` automated tests (`79` backend + `73` frontend) pass against Mongoose schemas and mocked DB/API harnesses, and Atlas startup/seeding succeeded; **live interactive browser verification across desktop, tablet, and mobile viewports (including Phase 14–16 animations, spotlight, QR optics, sound output, and `DigitalTicketPass` screenshots) remains pending manual Chrome QA** because Chrome remote debugging was unavailable in this environment.
