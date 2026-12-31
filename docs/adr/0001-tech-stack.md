# 0001. Use Next.js, FastAPI and PostgreSQL as the technology stack

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Framework default, confirmed by the product owner's instruction to follow claude-framework

## Context
InstaViv AI needs a web application with a rich, SEO-capable UI, a typed and well-documented HTTP API, and a reliable relational data store. The team wants one consistent stack across projects so that standards, CI, and AI-assisted workflows (Claude Code framework) can be reused. Python is preferred for backend work (data processing / AI integrations), TypeScript for the UI.

## Options considered
1. **Next.js + FastAPI + PostgreSQL** — separate TS frontend and Python API.
   - Pros: best-in-class React framework (SSR/RSC); FastAPI gives typed validation and automatic OpenAPI; Python ecosystem for data/AI; PostgreSQL is robust and feature-rich; clear separation of concerns.
   - Cons: two languages and two deployables; types must be shared via OpenAPI generation.
2. **Next.js full-stack (TypeScript end to end) + PostgreSQL** — API routes/server actions with Prisma or Drizzle.
   - Pros: single language and deployable; shared types.
   - Cons: weaker fit for Python-centric data/AI work; business logic tends to blur into UI code.
3. **Django + server-rendered templates/HTMX + PostgreSQL**
   - Pros: batteries included (admin, auth, ORM); one deployable.
   - Cons: less suited to highly interactive UIs; less alignment with the React ecosystem.

## Decision
Use **Next.js (App Router, TypeScript strict)** for the frontend, **FastAPI (Python 3.12, Pydantic v2)** for the API, **PostgreSQL 16** with **SQLAlchemy 2.x (async) + Alembic**, packaged with **Docker**, CI on **GitHub Actions**, and **uv** / **npm** for dependency management. Because it best balances UI capability, a typed and documented API contract, Python ecosystem access, and operational maturity.

Supporting choices (change via new ADRs):
- Primary keys: UUID (`gen_random_uuid()`), so ids never reveal how many enquiries exist
- Auth: team sign-in only, with server-side sessions (ADR-0005). Visitors have no accounts
- Frontend data fetching: static Server Components on public pages, whose only request is one POST. The team page loads live data with TanStack Query, the framework's standard; no public page loads that code
- Testing: pytest + httpx, Vitest + Testing Library, Playwright

## Consequences
- Positive: strong typing at every boundary; generated API docs and frontend types; reusable standards and CI.
- Negative: two toolchains to maintain; must keep OpenAPI-generated types in sync; extra network hop between web and api.
- Follow-up: set up `openapi-typescript` generation; production hosting is described in `docs/RUNBOOK.md`.
