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
- A MongoDB Atlas connection string (required when running the backend server)

## Environment Setup

1. Copy `.env.example` to `.env` at the repository root (or inside `server/.env`):

   ```bash
   cp .env.example .env
   ```

2. Update `MONGODB_URI` with your MongoDB Atlas URI and set a strong `JWT_SECRET` for upcoming auth phases.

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

I am using an AI coding assistant (**Antigravity**) in an incremental, human-in-the-loop workflow where I act as the decision-maker and reviewer for every step.

### How AI Was Used (Phase 0 — Project Foundation)
- **Architectural Planning & Scaffolding**: Assisted in designing the monorepo layout (`client/`, `server/`, `docs/`, `prompts/`), strict TypeScript configs, Express/Mongoose foundation, Tailwind CSS integration, and automated test harnesses.
- **Documentation Drafting**: Helped structure initial architecture docs, assessment roadmap, and prompt-preservation guidelines.

### How I Verified & Controlled Output
- Enforced strict constraints: foundation only, no premature business features, TypeScript `strict` mode enabled across both apps, and no secrets committed.
- Reviewed generated configurations, dependencies, and tests before running typechecks, linters, builds, and unit/API tests directly in the terminal.
- Preserved AI interaction guidance in [`prompts/`](prompts/README.md) and kept final git staging/committing strictly under human approval.
