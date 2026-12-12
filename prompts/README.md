# AI Prompts & Complete Conversation Preservation

This directory preserves **complete AI conversation exports**, prompts, and architectural review decisions from building the **Event Ticket Booking System** for the Incubyte Software Craftsperson Apprenticeship assessment.

## Why Preserve Complete AI Conversations?

Transparency in AI-assisted software craftsmanship means treating full AI interactions as part of the engineering record rather than sharing only final code:

1. **Full Traceability**: Preserves exact user prompts, AI proposals, follow-up corrections, and how edge cases or architecture evolved across turns.
2. **Accountability**: Demonstrates human-in-the-loop guidance, critical review, and verification against real terminal output.
3. **Auditability**: Allows reviewers to inspect the complete context behind design decisions, trade-offs, and bug fixes.

## How to Export & Preserve Complete Conversations

After completing each milestone or session, export the full conversation transcript from your AI assistant/IDE and save it here without trimming or rewriting the dialogue:

1. **Export the full transcript** (Markdown `.md` or raw `.json` export) covering every prompt and AI response from start to finish of the phase.
2. **Name files chronologically** by phase or session so the project history reads in order:
   - `01-project-foundation.md` — Repository inspection, monorepo setup, tooling, and verification
   - `02-user-registration.md` — Phase 1 implementation and review
   - `03-...` — Subsequent feature phases
3. **Include session metadata at the top** (optional short header above the raw export):
   - Date, tool/assistant used, and milestone scope
   - Verification commands actually executed (`npm run typecheck`, `npm run lint:client`, `npm run build`, `npm test`) and observed results
4. **Keep prompts and responses verbatim** (only redact sensitive credentials as described below) so reviewers see the authentic iterative workflow.

## Privacy & Security Rule

- **Before committing**, inspect every exported conversation and **redact** any real `.env` values, MongoDB Atlas connection strings, passwords, API keys, or JWT secrets using placeholders (for example, `<MONGODB_URI>` or `<JWT_SECRET>`).
- Never commit unredacted secrets or personal tokens inside `prompts/`.
