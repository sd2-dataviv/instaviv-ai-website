# Plan: <Feature name>

- **Date:** YYYY-MM-DD
- **Status:** Draft | Agreed | In progress | Done
- **Related:** <issue/ticket>, <ADR links>

## Context
<Problem, who it is for, desired outcome. Why now.>

## Scope
**In:** ...
**Out:** ...

## Assumptions & open questions
- Assumption: ...
- Question (answered?): ...

## User flows
1. ...
Error states: ...

## API contract
| Method | Path | Auth / who | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | /api/v1/... | logged-in, owner | `XCreate` | 201 `XRead` | 409 duplicate, 422 |

## Data model & migration
- Tables/columns/indexes/constraints: ...
- Migration strategy (expand/contract? backfill?): ...

## Backend changes
- `app/api/v1/...`, `app/services/...`, `app/repositories/...`, `app/schemas/...`

## Frontend changes
- Routes/components, data fetching & cache invalidation, forms, states

## Security considerations
- Threat → control

## Observability
- Logs / metrics / audit events

## Tasks
- [ ] 1. ... (files) — verify by ...
- [ ] 2. ...

## Test plan
| Behaviour | Level | Cases |
|---|---|---|
| Create X | integration | success, duplicate→409, invalid→422, anon→401, other user→404 |

## Risks & rollout
- Risk → mitigation
- Rollback: ...

## ADRs needed
- ...
