---
paths:
  - "backend/**/*.py"
  - "backend/pyproject.toml"
---

# Backend standards (FastAPI + Python)

## Layering (strict, one direction)
`api/v1 (routers)` → `services` → `repositories` → `models`

- **Routers**: HTTP concerns only. Parse/validate input via Pydantic schemas, resolve dependencies, call one service method, return a response schema. No SQL, no business rules.
- **Services**: business logic, orchestration, transactions, and **authorization decisions** (ownership, roles). Raise domain exceptions, never `HTTPException`.
- **Repositories**: the only place that builds SQLAlchemy queries. Return ORM objects or primitives; no business rules.
- **Models**: ORM mapping only. **Schemas**: Pydantic I/O contracts. Never return ORM objects directly from a router; always a response schema (`response_model=` or return type).
- Cross-cutting code (config, security, logging, error handlers, dependencies) lives in `app/core/`.

## Typing & style
- Python 3.12+, full type hints on every function signature; `mypy --strict` must pass.
- Use `from __future__ import annotations` only where needed; prefer modern syntax (`list[str]`, `X | None`).
- Ruff is the linter and formatter. Don't hand-format; don't disable rules without a comment.
- Functions do one thing; keep them short. Prefer pure functions for logic that can be unit-tested.
- No mutable default arguments, no wildcard imports, no global mutable state.

## Dependency injection
- Use FastAPI `Depends` for DB sessions, current user, settings and services.
- Provide `get_db()` (one `AsyncSession` per request) and `get_current_user()` in `app/core/deps.py`.
- Services receive their collaborators (session/repositories) through constructors or `Depends` so tests can swap them.

## Validation
- Every request body, query and path parameter is typed with Pydantic / FastAPI types. Use constrained types (`Field(min_length=..., max_length=...)`, `EmailStr`, `conint`, enums) rather than validating by hand.
- Separate schemas per purpose: `XCreate`, `XUpdate` (all optional), `XRead`. Never accept fields the client must not set (ids, owner_id, role, timestamps).
- Configure `model_config = ConfigDict(extra="forbid")` on input schemas.

## Errors
- Define domain exceptions in `app/core/exceptions.py` (`NotFoundError`, `PermissionDeniedError`, `ConflictError`, `ValidationError`, ...).
- Register central exception handlers in `app/main.py` that map them to HTTP status codes and the standard error envelope:
  ```json
  { "error": { "code": "not_found", "message": "Project not found", "details": {} }, "request_id": "..." }
  ```
- A catch-all handler logs the exception with stack trace and returns a generic 500 — never leak internals, stack traces or SQL to clients.

## Async & performance
- Use async end to end (`async def` routes, `AsyncSession`, async HTTP clients like `httpx.AsyncClient`). Never call blocking I/O in an async route; offload CPU-bound work.
- Set timeouts on every outbound HTTP call. Reuse clients (lifespan-managed), don't create one per request.
- Paginate every list endpoint. Avoid N+1 queries (`selectinload`/`joinedload`).
- Long-running work goes to a background worker/queue, not the request cycle.

## Configuration
- All settings via `pydantic-settings` in `app/core/config.py`, loaded from environment. Fail fast at startup when required settings are missing.
- No environment-specific `if` branches scattered through code; drive behaviour through settings.

## Logging & observability
- Structured (JSON) logging via the standard `logging` module configured once in `app/core/logging.py`. No `print`.
- Include `request_id` (middleware-generated, returned in `X-Request-ID`) in every log line.
- Never log secrets, tokens, passwords or full PII.
- Expose `GET /health` (liveness) and `GET /ready` (checks DB) endpoints.

## App structure
- `app/main.py` builds the app via a factory (`create_app()`), registers routers, middleware, exception handlers and a `lifespan` for startup/shutdown.
- Routers grouped by resource: `app/api/v1/<resource>.py`, included under `/api/v1`.
