---
name: db-migration
description: Safely create, review and test an Alembic migration for a SQLAlchemy model change — autogenerate, hand-review for data loss and locking, zero-downtime patterns, upgrade/downgrade round-trip, then database review. Use for any database schema change.
---

# Create a database migration

Rules live in `.claude/rules/database.md`. Never edit a migration that has been merged; never run migrations against a non-local database from this workflow.

## 1. Preconditions
- Local Postgres is running (`docker compose up -d db`) and at head: `cd backend && uv run alembic current` / `uv run alembic upgrade head`.
- Single head: `uv run alembic heads` (if multiple, create a merge revision first and tell the user).

## 2. Change the models
Edit `app/models/...` using typed SQLAlchemy 2.0 style. Add constraints, indexes (every FK and frequently filtered column), `NOT NULL` where appropriate, explicit `ondelete`.

## 3. Generate
```bash
cd backend
uv run alembic revision --autogenerate -m "add archived_at to projects"
```

## 4. Hand-review the generated file (mandatory)
- Does it contain **only** the intended changes? Remove unrelated noise.
- **Renames** appear as drop + add → replace with `op.alter_column(..., new_column_name=...)` / `op.rename_table` to avoid data loss.
- Server defaults, enum type creation/alteration, and constraint names are correct.
- `downgrade()` truly reverses `upgrade()`.
- No imports of application models inside the migration (use `sa.table`/`sa.column` for data steps).
- **Large or live tables** — apply the zero-downtime pattern:
  - New required column: add nullable (or with server default) → backfill in batches (separate migration) → add `NOT NULL` later.
  - Index: `op.create_index(..., postgresql_concurrently=True)` inside `with op.get_context().autocommit_block():`.
  - FK on big table: add with `postgresql_not_valid=True`, then `VALIDATE CONSTRAINT` in a follow-up.
  - Drop/rename column: expand → deploy code that no longer uses it → contract in a later release.
- Preview SQL: `uv run alembic upgrade <down_rev>:<new_rev> --sql`.

## 5. Round-trip test
```bash
uv run alembic upgrade head
uv run alembic downgrade -1
uv run alembic upgrade head
```
All three must succeed. Then run the backend test suite: `uv run pytest`.

## 6. Review & document
- Run the `database-reviewer` agent on the change and resolve findings.
- Update `docs/DATABASE_SCHEMA.md` (tables, columns, indexes, relationships).
- In the final report, state: migration file name, whether it is reversible, locking risk, and any required deploy ordering (e.g. "deploy code before contract migration").
