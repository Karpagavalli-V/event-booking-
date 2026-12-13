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

## 4. Implemented Backend Architecture (`server/`)

- **Configuration & Bootstrapping**:
  - `src/config/env.ts` — Loads `.env` (`server/.env` or repo root `.env`) and validates runtime configuration (`NODE_ENV`, `PORT`, `MONGODB_URI`, `CLIENT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `validateStartupEnv`).
  - `src/config/database.ts` — Encapsulates Mongoose connection lifecycle (`connectDatabase`, `disconnectDatabase`, `getDatabaseStatus`).
  - `src/scripts/seedAdmin.ts` & `src/services/adminBootstrapService.ts` — Out-of-band, idempotent initial admin CLI reading `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` strictly from env variables.
  - `src/scripts/seedEvents.ts` & `src/services/demoSeedService.ts` — Safe, idempotent development catalog seeder (`npm --prefix server run seed:events`) inserting 18 synthetic upcoming events across 9 categories and 6 Indian cities without altering existing events, seats, bookings, or users.
- **HTTP Layer & Security Middleware**:
  - `src/app.ts` & `src/server.ts` — Configures `helmet`, `cors` (restricted to `CLIENT_URL`), `express.json()`, `/api/health`, API route mounts, `notFoundHandler`, centralized `errorHandler` (including safe `400` responses on malformed JSON), and `SIGINT`/`SIGTERM` shutdown.
  - `src/middleware/authMiddleware.ts` — Verifies `Bearer` `HS256` JWTs with mandatory `exp` claims (`authenticate`) and enforces RBAC (`authorizeRoles('admin')`).
  - `src/middleware/rateLimit.ts` — Fixed-window in-memory rate limiter (`createRateLimiter`) guarding `/api/auth/register` and `/api/auth/login` in non-test environments.
- **Domain Models, Services & Routes**:
  - `models/` (`User.ts`, `Event.ts`, `Booking.ts`) — Strict Mongoose schemas (`Event` supports optional `city`, `description`, `isFeatured`, `isTrending` and indexes `{ category: 1, dateTime: 1 }` and `{ city: 1, dateTime: 1 }`), unique indexes (`email`, `eventCode`, partial unique `{ user, event, idempotencyKey }`), and `toJSON` cleanup hiding password hashes and `__v`.
  - `services/` (`authService.ts`, `eventService.ts`, `bookingService.ts`, `demoSeedService.ts`), `controllers/`, and `routes/` (`authRoutes.ts`, `eventRoutes.ts`, `bookingRoutes.ts`) — Enforce role rules, keyword/`city`/category/date/price filtering, `sort` (`date_asc`, `price_asc`, `price_desc`), `availableSeats` protection + `seatAdjustment`, atomic MongoDB replica-set ticket booking/cancellation, and `Idempotency-Key` replay safety.
  - `tests/` — Jest + Supertest test suite (`13` suites, `79` tests) covering config isolation, demo seed idempotency, schemas, auth, RBAC, event CRUD/search/`city`/`sort`, concurrent booking/cancellation transactions, and rate limiting.

## 5. Implemented Frontend Architecture (`client/`)

The StagePass client is structured as a strict TypeScript SPA (`@tailwindcss/vite` Tailwind CSS v4, custom SVG iconography, Vitest + React Testing Library) without external routing dependencies:

- **Application Shell, Routing & Auth State**:
  - `src/App.tsx` — Root orchestrator managing `sessionStorage` session persistence, `postAuthSection` redirect targets, global `subscribeUnauthorized` automatic `401` sign-out, toast notifications, and conditional view rendering alongside `<Navbar />` and `<Footer />`.
  - `src/utils/navigation.ts` — Browser History API synchronization (`parseSectionFromPath`, `resolveGuardedSection`, `syncBrowserUrl`, `popstate` support) mapping `/`, `/events`, `/bookings`, `/admin`, and `/auth` while blocking unauthenticated access to `/bookings` and non-admin access to `/admin`.
- **Top-Level Navigation & Views**:
  - `src/components/Navbar.tsx` — Sticky header with brand home trigger, `Home` / `Discover Events` / `Search` links, conditional `My Bookings` (authenticated) and `Admin` (`role === 'admin'`) navigation, an optional **muted-by-default** Web Audio sound toggle (`aria-pressed`), responsive mobile drawer toggle (`aria-expanded`), and user/role indicator.
  - `src/components/Footer.tsx` — Persistent footer with StagePass brand identity, platform links (`Home`, `Discover Events`, `My Bookings`, `Login / Register`), category filter triggers, booking workflow/policy anchors honoring `getPreferredScrollBehavior()`, and copyright info.
  - `src/components/LandingPage.tsx` — Dedicated StagePass marketing homepage at `/` featuring a parallax-layered hero backdrop (`ParallaxHeroLayer`), word-staggered `StaggeredHeadline` with preserved `aria-label`, asymmetric 12-column featured category mosaic, live upcoming highlights (`fetchUpcomingEvents()`) wrapped in 3D `TiltCard` ticket-stub cards, `Why StagePass` benefits, 3-step `How It Works` journey, closing CTA with magnetic actions, `SectionSeparator` dividers, and `EventDetailModal`.
  - `src/components/EventDiscovery.tsx`, `EventFilters.tsx`, `EventCard.tsx`, `EventCarousel.tsx` — Event marketplace at `/events` supporting category pre-filtering from `/`, parallax hero header with genuine-data `AnimatedCounter` KPIs (`Live Events`, `Seats Open`), **Explore by Category** (6 visual cards), **Explore by City** (6 Indian city pills), `city` and `sort` (`date_asc`, `price_asc`, `price_desc`) controls, date/price validation, **Featured Spotlight** (`TiltCard` + `EventCard`), **Trending Events** interactive horizontal `EventCarousel` (snap-scroll track, prev/next controls, `ArrowLeft`/`ArrowRight` keyboard support), **Upcoming Events** grid with **Load More Events** (`6` per page staggered per batch), shimmer skeletons, and empty states.
  - `src/components/EventDetailModal.tsx`, `DigitalTicketPass.tsx` — Accessible `max-w-2xl` detail modal with compact full-width `EventPoster`, interactive `Overview` and `Schedule & Policy` tabs (derived strictly from real event metadata), quantity stepper, reactive `Total Price` (`valuePop`), and full-width (`md:col-span-12`) `DigitalTicketPass` confirmation reveal. `DigitalTicketPass` uses a two-compartment responsive grid (`sm:grid-cols-[minmax(0,1fr)_184px]` on desktop/tablet, single-column stacked on mobile) isolating event details, `tabular-nums` ticket/total alignment, and `break-all` references from the dedicated right/bottom QR stub container without overlap.
  - `src/components/AuthView.tsx`, `LoginForm.tsx`, `RegisterForm.tsx` — Split-showcase accessible tablist/tabpanel UI with animated mode switching and optional sound feedback on explicit toggle.
  - `src/components/MyBookings.tsx` — User booking pass list filtered by `All` / `Confirmed` / `Cancelled` tabs, shimmer skeletons, two-step pre-event `ConfirmModal` cancellation, and a **View Digital Pass** `max-w-xl` modal (with dedicated top header clearance above `DigitalTicketPass` so the close button never crowds status badges).
  - `src/components/AdminDashboard.tsx` & `EventForm.tsx` — Role-guarded Admin Studio displaying `AnimatedCounter` inventory KPIs, event creation/editing (`City`, `Description`, `availableSeats` protected unless explicit `seatAdjustment` is provided), inline `Add Seats`, and `ConfirmModal` delete confirmation.
- **Motion System, QR Verification, Audio, Assets & API Clients**:
  - `src/utils/motion.ts`, `src/components/ui/MotionPrimitives.tsx`, `src/index.css` — Zero-dependency GPU-accelerated animation framework (`MOTION_TIMING`, `MOTION_VARIANTS`, `getStaggerStyle`, `getPreferredScrollBehavior`, `PageTransition`, `ScrollReveal`, `StaggeredHeadline`, `ScrollProgressIndicator`, `CursorSpotlight`, `TiltCard`, `ParallaxHeroLayer`, `AnimatedCounter`, `SectionSeparator`, shimmer/ticket keyframes). Pointer-dependent motion (`TiltCard`, `CursorSpotlight`, magnetic CTAs, `ParallaxHeroLayer`) disables automatically on touch/coarse pointers and when `(prefers-reduced-motion: reduce)` matches.
  - `src/utils/qrCode.ts` & `src/components/ui/TicketQrCode.tsx` — Pure-TypeScript ISO/IEC 18004 Byte-mode QR encoder (Versions 1–4, ECC Level L, GF(256) Reed-Solomon ECC, BCH(15,5) format bits, mask penalty scoring) with a 4-module quiet zone (`quietZone = 4`). Strict `isValidBookingReference` validation (`^[A-Za-z0-9_-]{3,64}$`) ensures QR SVGs render only for genuine backend booking identifiers (returning `null` otherwise; zero fabricated codes).
  - `src/utils/sound.ts` — Optional Web Audio API feedback tones (`tap`, `select`, `success`, `error`) defaulted strictly to **off (`false`)**, never autoplaying, and gated by `prefers-reduced-motion`.
  - `src/components/ui/` (`Badge.tsx`, `Button.tsx` with desktop magnetic CTA support, `ConfirmModal.tsx`, `EventPoster.tsx`, `Icons.tsx`, `Modal.tsx` with `max-h-[90vh] overflow-x-hidden overscroll-contain`, `ToastBanner.tsx`), `src/components/TextInputField.tsx`, `src/utils/posters.ts`, `src/utils/format.ts`, and `8` local `.jpg` photography assets (`src/assets/`).
  - `src/services/` (`apiClient.ts`, `authApi.ts`, `eventApi.ts`, `bookingApi.ts`) — Normalized `fetch` wrapper reading `VITE_API_BASE_URL`, attaching Bearer tokens, translating `401` errors to session expiration, and throwing typed `ApiHttpError` messages.
- **Frontend Testing**: Vitest + React Testing Library (`17` test files, `73` tests) covering `LandingPage`, `App` History routing/RBAC/sound toggle, `EventDiscovery` marketplace (city, category, sort, pagination, descriptions), `EventCarousel`, `DigitalTicketPass` & responsive non-overlapping modal layout, `qrCode` ISO/IEC 18004 Reed-Solomon & round-trip V1–V4 decoding, `MotionPrimitives` (including `<StrictMode>` counter & reduced-motion regressions), `sound` gating, `AdminDashboard`, `EventForm`, `MyBookings`, auth forms, services, and `clientEnv`.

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
