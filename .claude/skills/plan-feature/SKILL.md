---
name: plan-feature
description: Turn a feature request or requirement into an agreed implementation plan (scope, API contract, schema changes, tasks, risks, test plan) saved in docs/plans/. Use before implementing any non-trivial change — more than two files, a schema change, auth/permissions, a public API, or a new integration.
---

# Plan a feature

Produce a plan good enough that another engineer could implement it without asking questions. Do not write application code during this skill.

## 1. Understand
- Start from the requirement in `docs/requirements/<feature>.md` if one exists. If not, and the feature is more than a small change, offer to write one first from `docs/requirements/_TEMPLATE.md` by interviewing the user — especially the **acceptance criteria**, which become the test plan.
- Restate the request in one paragraph: the user problem, who benefits, and the expected outcome.
- Read what exists: `docs/ARCHITECTURE.md`, `docs/API_SPECIFICATION.md`, `docs/DATABASE_SCHEMA.md`, relevant ADRs in `docs/adr/`, `docs/DEVELOPMENT_ROADMAP.md`, and the code areas affected (search for similar features to reuse patterns and utilities).
- List open questions about business rules, permissions, edge cases, and non-functional requirements (volume, latency, data retention). **Ask the user** about anything that changes the design; don't invent business rules. State assumptions explicitly for the rest.

## 2. Design
Decide (and justify briefly):
- **Scope**: in / out (explicitly list what you are not doing).
- **User flows**: the main path and the error states the UI must show.
- **API contract**: each endpoint — method, path, auth requirement, who is authorized, request schema, response schema, error codes. Follow `.claude/rules/api-design.md`.
- **Data model**: new/changed tables, columns, types, constraints, indexes, ownership/tenant scoping; migration strategy (zero-downtime if the table is large or live). Follow `.claude/rules/database.md`.
- **Backend**: which routers, services, repositories, schemas change; where authorization is enforced; transactions; background jobs; external calls (timeouts, retries, idempotency).
- **Frontend**: routes/pages, server vs client components, data fetching and cache invalidation, forms and validation, loading/empty/error states, accessibility.
- **Security**: threats specific to this feature (IDOR, injection, abuse/rate limiting, data exposure) and the controls.
- **Observability**: logs/metrics/audit events worth adding.
- If the design introduces a significant or hard-to-reverse decision (new dependency, pattern, infrastructure), mark it as needing an ADR.

## 3. Break down
An ordered task list of small, independently verifiable steps, typically:
1. Migration + models → 2. Repository → 3. Service + authorization → 4. Schemas + router → 5. Backend tests → 6. API client + types → 7. UI → 8. Frontend tests / E2E → 9. Docs.
Each task names the files it touches and how to verify it.

## 4. Test plan
Map every acceptance criterion to at least one test. For each behaviour: success, validation failure, not found/conflict, unauthenticated, unauthorized (other user/role), plus E2E journeys if user-facing and critical.

## 5. Risks & rollout
Risks with mitigations; migration/rollback plan; feature flag if needed; follow-ups deliberately deferred.

## 6. Write and review
- Save to `docs/plans/YYYY-MM-DD-<feature-slug>.md` using the structure in [plan-template.md](plan-template.md).
- For plans that add modules, integrations, or schema changes, run the `architecture-reviewer` agent on the plan and incorporate its feedback.
- Present a concise summary to the user and get agreement before implementing.
