---
paths:
  - "backend/tests/**"
  - "frontend/**/*.test.{ts,tsx}"
  - "frontend/**/*.spec.{ts,tsx}"
  - "frontend/e2e/**"
---

# Testing standards

## Principles
- Every behaviour change ships with tests. Bug fixes start with a failing regression test.
- Test behaviour through public interfaces, not implementation details. Tests must be deterministic: no real network, no reliance on wall-clock time or test order.
- Cover the **success path, failure paths (validation, not found, conflicts), and authorization boundaries** (unauthenticated → 401, wrong user/role → 403/404).
- **Never claim tests pass without running them.** Report the command and the actual result. Never delete, skip or weaken a failing test to make a suite green — fix the cause or report it.

## Backend (pytest)
- Layout: `backend/tests/unit/` (services, pure logic; fast, no DB) and `backend/tests/integration/` (API + real Postgres).
- Integration tests run against a real PostgreSQL (docker compose service or CI service container), not SQLite — behaviour differs.
- Each test runs in a transaction that is rolled back, or on a fresh schema; tests never depend on each other.
- API tests use `httpx.AsyncClient` with `ASGITransport(app=app)` and `pytest-asyncio`. Override dependencies (`app.dependency_overrides`) for auth/current user rather than patching internals.
- Build test data with factories (`factory-boy` or small helper functions), not large shared fixtures.
- Mock only at system boundaries (external HTTP via `respx`, email, payment providers). Freeze time with `time-machine` when needed.
- Coverage floor: 80% lines on `app/` (enforced in CI via `--cov-fail-under`). Coverage is a floor, not a goal — prioritise meaningful cases.

Minimal API test pattern:
```python
async def test_cannot_read_other_users_project(client_as, user_factory, project_factory):
    owner, other = await user_factory(), await user_factory()
    project = await project_factory(owner=owner)
    resp = await client_as(other).get(f"/api/v1/projects/{project.id}")
    assert resp.status_code == 404
```

## Frontend
- Unit/component: Vitest + React Testing Library. Query by role/label/text as a user would (`getByRole`), not by class names or test ids unless unavoidable. Use `user-event` for interactions.
- Mock the network with MSW, not by mocking `fetch` per test.
- E2E: Playwright for critical user journeys (sign up, log in, core workflow, payment). Keep the suite small and stable; run against a seeded environment.
- Check accessibility in component tests where cheap (`jest-axe`/`vitest-axe`) and in Playwright (`@axe-core/playwright`) for key pages.

## Naming & structure
- Test names describe behaviour: `test_create_project_rejects_duplicate_name`, `it("shows an error when the email is taken")`.
- Arrange / Act / Assert, one behaviour per test. Keep tests readable over DRY.

## Running
- Backend: `cd backend && uv run pytest` (subset: `uv run pytest tests/integration/test_projects.py -k duplicate`)
- Frontend: `cd frontend && npm test` · E2E: `npx playwright test`
- Run the narrowest relevant subset while iterating, then the full suite for the touched side before declaring done.
