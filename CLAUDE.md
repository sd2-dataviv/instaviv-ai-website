# InstaViv AI

Welcoming AI education website for children, young adults and non-technical adults: five courses, a course finder and course-specific enrolment, backed by Dataviv Technologies.

> This file is the engineering handbook for Claude Code in this repo. Keep it short.
> Detailed standards live in `.claude/rules/` (loaded automatically, path-scoped),
> workflows in `.claude/skills/`, reviewers in `.claude/agents/`, and project facts in `docs/`.

## Project overview
- **Purpose:** help a visitor who knows nothing about AI find the right one of five InstaViv courses and send a course-specific enquiry, mostly on a phone and mostly from Instagram. Replaces the static page at enroll.datavivtech.in.
- **Users:** anonymous visitors (parents, young adults, non-technical adults), and a handful of InstaViv team members who sign in to a private page to follow up enquiries. Visitors have no accounts.
- **Status:** in development. The old static page is still live.

## Stack
- **Frontend:** Next.js (App Router) + React + TypeScript (strict), Tailwind, zod
- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.x (async), Alembic
- **Database:** PostgreSQL 16
- **Infra:** Docker / docker compose, Nginx + HTTPS in production, GitHub Actions CI

## Repository map
```
frontend/src/
  app/[locale]/      public pages (static, one per language)
  app/team/          private team page (English, no analytics, strict CSP, own hostname)
  components/        ui/ (presentational), illustrations/, and one folder per feature
  content/           all copy, typed, in en/ and hi/ (same shape enforced by the compiler)
  i18n/              locale config and path helpers
  lib/               api client, validation, analytics, pure logic (finder, activities)
backend/app/
  api/v1/            routers (HTTP only: parse, call service, return schema)
  services/          business logic + authorization decisions
  repositories/      database access (SQLAlchemy queries only)
  models/            SQLAlchemy ORM models
  schemas/           Pydantic request/response models
  core/              config, security, logging, exception handlers, deps
backend/alembic/     migrations (never edit one that has been merged)
backend/tests/       pytest (unit/ and integration/)
docs/                architecture, API spec, schema, ADRs, plans, runbook
```

## Commands
Run from the repo root unless noted. Always run the relevant checks after a change.

| Task | Backend (`cd backend`) | Frontend (`cd frontend`) |
|---|---|---|
| Install | `uv sync` | `npm ci` |
| Dev server | `uv run uvicorn app.main:app --reload` | `npm run dev` |
| Tests | `uv run pytest` | `npm test` |
| Lint | `uv run ruff check .` | `npm run lint` |
| Format | `uv run ruff format .` | `npm run format` |
| Type check | `uv run mypy app` | `npm run typecheck` |
| Build | `docker compose build api` | `npm run build` |

- Full stack: `docker compose up --build`
- New migration: `cd backend && uv run alembic revision --autogenerate -m "<message>"` (use the `db-migration` skill)
- Apply migrations: `cd backend && uv run alembic upgrade head`
- E2E: `cd frontend && npx playwright test`
- Regenerate frontend API types after any backend schema change: `cd frontend && npm run gen:api`
- The local database listens on **15432** (5432 is often taken by a local PostgreSQL, and Windows reserves many ports above 49151).

## How to work in this repo
1. **Understand first.** Read the relevant code, `docs/ARCHITECTURE.md` and any ADRs. Ask when requirements are ambiguous; never guess at business rules.
2. **Plan non-trivial work** with the `plan-feature` skill (anything touching >2 files, the schema, auth or a public API). Get the plan agreed before coding.
3. **Implement in small, verifiable steps.** Follow existing patterns before inventing new ones. Use the `new-endpoint` and `db-migration` skills for those tasks.
4. **Test.** Add or update tests for every behaviour change (success, failure and authorization paths). Run them.
5. **Review.** Before calling a task done, run the `code-reviewer` agent; also run `security-reviewer` for auth/input/data-exposure changes, `database-reviewer` for models/migrations/heavy queries, and `architecture-reviewer` for new modules or cross-layer changes. Fix what they find or explain why not.
6. **Report** (see Definition of Done).

## Non-negotiables
- Never hardcode secrets, tokens or credentials. Config comes from environment variables via `app/core/config.py`; document new variables in `.env.example`.
- Never change the database schema without an Alembic migration. Never edit a merged migration; write a new one.
- Validate every external input at the boundary (Pydantic on the backend, zod on the frontend).
- Every endpoint that touches user data enforces authentication **and** authorization (ownership/role) in the service layer.
- Never claim tests, lint or type checks pass without running them in this session. Report real output, including failures.
- No new dependency without a stated reason; prefer the standard library and what is already installed.
- Don't silence errors (`except: pass`, `// @ts-ignore`, `# type: ignore`, `eslint-disable`) without a comment explaining why.
- Keep changes scoped to the task. Note unrelated problems instead of fixing them silently.

### Specific to this project
- **Never publish an unconfirmed fact.** Prices, ages, durations, certificates, teaching languages, testimonials and lab photos are typed as `Fact<T>` or need a recorded permission. Open items live in `docs/CONTENT_TO_CONFIRM.md`; ask, don't invent.
- "Self-paced" and "AI learning assistant" describe the three young-adult courses only.
- Enquiries are personal data: only signed-in team members can read them, nothing logs them, they never appear in URLs, and forms never ask for a child's details.
- The new site does not use Google Apps Script (owner's decision, ADR-0002). The old live page still does: never submit its form, and never send test traffic to the real GA4 property.
- Nothing from Google or any other third party loads on the team page.
- Every string on a public page exists in every language. Copy lives in `src/content`, not in components.

## Definition of Done
A task is complete only when all of these are true:
- [ ] Behaviour implemented as agreed; edge cases and error paths handled
- [ ] Tests added/updated and **run**; all relevant suites pass
- [ ] Lint, format and type checks pass for the touched side(s)
- [ ] Migrations created and tested upgrade + downgrade (if schema changed)
- [ ] Reviewer agent(s) run and findings resolved or explicitly deferred
- [ ] Docs updated: `docs/API_SPECIFICATION.md`, `docs/DATABASE_SCHEMA.md`, ADR, `.env.example`, as applicable
- [ ] Final report lists: changed files, commands run with results, remaining limitations / follow-ups

## Where things are
- Standards (auto-loaded by path): `.claude/rules/` — backend, frontend, database, api-design, security, testing, git-workflow
- Workflows: `.claude/skills/` — plan-feature, new-endpoint, db-migration, systematic-debug, production-readiness, deploy, write-adr
- Reviewers: `.claude/agents/` — code-reviewer, security-reviewer, architecture-reviewer, database-reviewer, test-engineer
- Requirements: `docs/requirements/` · Decisions: `docs/adr/` · Plans: `docs/plans/` · Ops: `docs/RUNBOOK.md`

## Architecture
@docs/ARCHITECTURE.md
