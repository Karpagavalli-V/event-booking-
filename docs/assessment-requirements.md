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

> **Current Stage**: **Phases 0–16 Complete** — Core APIs, StagePass UI/UX Redesign, Dedicated `/` Marketing Landing Page, Discover Events Marketplace Upgrade, Safe 18-Event Development Seeding (verified live against MongoDB Atlas), Custom Motion System, Interactive `EventCarousel`, `DigitalTicketPass` with Validated ISO/IEC 18004 QR Code, Optional Muted-by-Default Sound Toggle, Visual/Functional Quality Audit, and Responsive Ticket Modal Fix Complete (**152/152** automated tests passing: **79** backend + **73** frontend across mocked DB/API harnesses; live Chrome DevTools browser verification remains pending, while complete AI conversation transcripts for Phases 0–16 are exported verbatim in `prompts/`).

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
8. **Phase 7 — Future Improvements & Polish** *(Complete · `c13f6b4`)*
   - Added `Idempotency-Key` support on `POST /api/events/:id/book` (partial unique compound index + duplicate-key replay handling)
   - Added eager `MONGODB_URI` & `JWT_SECRET` startup validation (`validateStartupEnv`) and zero-dependency auth route rate limiting (`createRateLimiter`)
   - Prevented adding seats to past events (`400`) and deleting events with active confirmed bookings (`409`)
   - Consolidated frontend API client (`apiClient.ts` with `ApiHttpError` & automatic `401` session-expiry handling) and `TextInputField`, persisted sessions safely in `sessionStorage`, added 2-step inline delete confirmation, clearer `MyBookings` disabled labels, live expiry intervals, and client-side filter range validation
9. **Phase 8 — Complete Frontend UI/UX Redesign** *(Complete)*
   - Established dark obsidian StagePass design system (`client/src/components/ui/*`, zero-dependency custom icons, Tailwind CSS v4 tokens)
   - Upgraded `Navbar`, `AuthView`, `EventDiscovery` spotlight & filters, `EventDetailModal` booking drawer, `MyBookings` pass cards, and `AdminDashboard` studio + RTL suites
10. **Phase 9 & Phase 10 — StagePass Landing Page & Visual Refinement** *(Complete)*
    - Separated `/` (`LandingPage.tsx`) and `/events` (`EventDiscovery.tsx`) via browser History API (`utils/navigation.ts`) with responsive mobile nav toggle and full `Footer.tsx`
    - Generated local stage and category photography (`client/src/assets/*.jpg`), asymmetric 12-column editorial category cards navigating to pre-filtered `/events`, ticket-stub featured event cards reading live API data, `Why StagePass` benefits, connected `01–03` workflow steps, reduced-motion CSS reveals (`index.css`), and `LandingPage.test.tsx` / `App.test.tsx`
11. **Phase 11 — Test Isolation Fix & Final Documentation** *(Complete)*
    - Isolated `env.mongodbUri` in `server/tests/config.test.ts` without modifying production database logic
    - Completed REST API & route reference and AI usage updates in `README.md`, `docs/architecture.md`, and `docs/assessment-requirements.md`
12. **Phase 12 — Discover Events Marketplace & Safe Demo Seeding** *(Complete)*
    - Added optional `city`, `description`, `isFeatured`, and `isTrending` fields on `Event` and extended `GET /api/events/search` with `city` filtering and `sort` (`date_asc`, `price_asc`, `price_desc`)
    - Built idempotent `npm --prefix server run seed:events` (`demoSeedService.ts` + `seedEvents.ts`) and seeded **18 synthetic upcoming events** across 9 categories and 6 Indian cities cleanly on MongoDB Atlas (`inserted 18` first run, `skipped 18` on repeat run)
    - Upgraded `/events` (`EventDiscovery.tsx`, `EventFilters.tsx`, `EventCard.tsx`, `EventPoster.tsx`, `EventDetailModal.tsx`, `EventForm.tsx`) with Explore by Category/City cards, Featured Spotlight, Curated Demo Picks (Trending), Load More pagination, sorting controls, and category photos
13. **Phase 13 — Cinematic Animation & Interaction System** *(Complete)*
    - Built zero-dependency CSS/React motion primitives (`utils/motion.ts`, `MotionPrimitives.tsx`, `index.css`) with `PageTransition`, `ScrollReveal`, `StaggeredHeadline` (preserving full ARIA heading names), `prefers-reduced-motion` support, and unit tests
14. **Phase 14 — Immersive Motion, Carousel, Digital Pass & Sound** *(Complete)*
    - Added desktop 3D tilt (`TiltCard`), cursor spotlight (`CursorSpotlight`), scroll progress bar (`ScrollProgressIndicator`), `ParallaxHeroLayer`, real-data `AnimatedCounter`, `SectionSeparator`, magnetic primary `Button`s, horizontal `EventCarousel`, modal `Overview` / `Schedule & Policy` tabs, ISO/IEC 18004 Byte QR encoder (`qrCode.ts` + `TicketQrCode.tsx` gated strictly on genuine booking references), `DigitalTicketPass` confirmation + My Bookings viewer, and off-by-default Web Audio sound toggle (`sound.ts`)
15. **Phase 15 — Visual & Functional Quality Audit** *(Complete)*
    - Audited pages, animations, accessibility, and QR encoding; fixed `AnimatedCounter` under React `<StrictMode>`, `ParallaxHeroLayer` vertical bleed headroom, reduced-motion JS scroll behavior (`getPreferredScrollBehavior`), and 4-module QR quiet zone with round-trip V1–V4 QR decode regression tests
16. **Phase 16 — Digital Ticket Pass Overlapping & Responsive Layout Fix** *(Complete)*
    - Refactored `DigitalTicketPass` into a two-compartment responsive grid (`sm:grid-cols-[minmax(0,1fr)_184px]` desktop stub / single-column mobile), placed booking confirmation passes full-width (`md:col-span-12`) inside a `max-w-2xl` `EventDetailModal`, added modal header clearance in `MyBookings`'s pass dialog, and added layout/wrapping regression tests (**152/152** total automated tests: **79** backend + **73** frontend)

## Pending Pre-Submission Verification

- **Interactive Browser QA**: Live backend startup, MongoDB Atlas connection, and idempotent 18-event seeding passed against Atlas; automated unit/API tests (`152/152`: `79` backend + `73` frontend) ran with mocked DB/API layers in Jest and JSDOM. Interactive desktop/tablet/mobile browser verification across Phases 12–16 (including Phase 16 `DigitalTicketPass` confirmation layout, live Chrome responsive checks/screenshots, QR mobile camera scanning, and live UI booking/cancellation against Atlas) remains **pending manual browser verification** because Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable in this environment.
- **Prompt Transcript Exports**: `prompts/` preserves verbatim session transcripts for Phases 0–16 (`01-project-foundation.md` through `11-audits-ticket-fix-and-submission-docs.md`) exported directly from raw session logs without summarization or fabrication (sensitive Atlas hostnames redacted as `<cluster-url>`).

## Craftsmanship Standards

- Every feature starts with clear requirements, tests, and clean incremental commits.
- Never commit `.env` files, API keys, or MongoDB credentials.
- Never report unverified or mocked-as-real test results.
- Keep AI prompts, decisions, and reviews documented in `prompts/` and `README.md`.
