---
name: new-endpoint
description: Step-by-step pattern for adding or changing a FastAPI endpoint end to end — Pydantic schemas, repository, service with authorization, router, central error handling, tests, OpenAPI/docs, and the frontend API client. Use whenever creating a new API endpoint or changing an existing contract.
---

# Add a backend endpoint

Follow the layering in `.claude/rules/backend.md` and the conventions in `.claude/rules/api-design.md`. Look at an existing resource first and mirror its structure; reuse shared dependencies (`get_db`, `get_current_user`), pagination helpers and exceptions.

## 0. Define the contract
Write down: method, path (`/api/v1/<plural-resource>`), who may call it, request schema, response schema, status codes and error codes. If it changes an existing contract, check frontend usages (`frontend/src/lib/api/`) and whether it is breaking (→ new version or additive change only).

## 1. Schemas — `app/schemas/<resource>.py`
- `XCreate` / `XUpdate` (all optional) / `XRead`, with `ConfigDict(extra="forbid")` on inputs and `from_attributes=True` on outputs.
- Constrained fields (`Field(min_length=1, max_length=200)`, enums, `EmailStr`). Never accept `id`, `owner_id`, `role`, timestamps from clients.
- List responses: `XList(items: list[XRead], next_cursor: str | None)`.

## 2. Model + migration (only if the schema changes)
Use the `db-migration` skill.

## 3. Repository — `app/repositories/<resource>.py`
- Query methods scoped by owner/tenant: `get_for_user(user_id, x_id)`, `list_for_user(user_id, limit, cursor)`.
- Eager-load relationships the response needs. No commits here.

## 4. Service — `app/services/<resource>.py`
- Business rules, transaction boundary, and **authorization** (ownership/role). Raise domain exceptions (`NotFoundError`, `PermissionDeniedError`, `ConflictError`) — never `HTTPException`.
- Return ORM objects or domain data; the router converts to schemas.

## 5. Router — `app/api/v1/<resource>.py`
```python
router = APIRouter(prefix="/projects", tags=["projects"])

@router.post(
    "",
    response_model=ProjectRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a project",
    responses={409: {"model": ErrorResponse}},
)
async def create_project(
    payload: ProjectCreate,
    current_user: CurrentUser,
    service: Annotated[ProjectService, Depends(get_project_service)],
) -> ProjectRead:
    project = await service.create(owner=current_user, data=payload)
    return ProjectRead.model_validate(project)
```
- Include the router in the v1 API router if new. Add rate limiting for abusable endpoints.

## 6. Tests — `backend/tests/`
- Unit tests for service rules; integration tests via `httpx.AsyncClient` for the endpoint.
- Required cases: success; validation error (422); not found (404); conflict (409) if applicable; unauthenticated (401); **another user's resource (404/403)**; pagination limits for lists.
- Run: `cd backend && uv run pytest tests/ -k <resource>` then the full suite, plus `uv run ruff check . && uv run mypy app`.

## 7. Contract & frontend
- Start the app and confirm the route in `/docs` (OpenAPI) has summary, response model and error responses.
- Regenerate frontend types if the project uses `openapi-typescript` (`npm run gen:api`), and add/update the function in `frontend/src/lib/api/`.
- Update `docs/API_SPECIFICATION.md` (and its changelog for any breaking change).

## 8. Review
Run the `code-reviewer` agent; run `security-reviewer` if the endpoint handles auth, permissions, user input beyond simple fields, files, or outbound URLs.
