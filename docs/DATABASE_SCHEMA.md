# Database schema — InstaViv AI

PostgreSQL 16 · models in `backend/app/models/` · migrations in `backend/alembic/versions/`.
Update this file together with every migration. Rules: `.claude/rules/database.md`.

## Conventions
- Primary keys are random UUIDs (`gen_random_uuid()`), so an id never reveals how many enquiries there are (ADR-0001).
- Every table has `created_at` and `updated_at` (`timestamptz`, default `now()`). They are left out of the tables below. All times are UTC.
- Closed sets of values are text with a CHECK constraint. The lists live in `backend/app/models/enums.py`; a new value needs a migration. Alembic does not notice a missing one, but `tests/integration/test_database.py` does.
- Constraint and index names follow the naming convention in `backend/app/models/base.py`.
- Enquiries belong to the team, not to one member, so there is no owner column.
- On the server, the API and the migrations use the role `app`, which owns this database and has no other rights. PostgreSQL does not log the errors of this role, because they can quote contact details. The administrator `postgres` works only inside the container (`deploy/db/app-role.sh`). In development, `app` is the administrator.

## Overview
```
team_members 1───* team_sessions
     1
     └──────────* enquiries (who changed the status last)
```

## Tables

### enquiries
The only copy of what visitors send. Personal data.

| Column | Type | Null | Notes |
|---|---|---|---|
| id | uuid | no | PK |
| idempotency_key | uuid | no | UNIQUE. The same form sent twice becomes one row |
| name | varchar(80) | no | |
| email | varchar(120) | no | CHECK lower case |
| phone | varchar(16) | no | CHECK 10 to 15 digits, with a leading `+` if the visitor typed one |
| course | varchar(32) | no | CHECK `ai-for-kids`, `ai-beginner`, `ai-intermediate`, `ai-advanced`, `ai-for-adults`, `not-sure` |
| preferred_language | varchar(32) | no | CHECK `en`, `hi`, `other` |
| consent_version | varchar(40) | no | which wording the visitor agreed to |
| consented_at | timestamptz | no | |
| page_url | varchar(2048) | no | page of the form |
| utm_source, utm_medium, utm_campaign, utm_term, utm_content | varchar(200) | yes | campaign, null without one |
| status | varchar(32) | no | default `new`. CHECK `new`, `contacted`, `enrolled`, `closed` |
| status_changed_at | timestamptz | yes | null until the first change |
| status_changed_by | uuid | yes | FK → team_members.id ON DELETE SET NULL |

Indexes besides the keys: `ix_enquiries_created_at_id` (created_at DESC, id DESC) for the list and its paging, `ix_enquiries_status_changed_by`. Search and filters read the whole table, which is fine for some ten thousand rows.

### team_members
| Column | Type | Null | Notes |
|---|---|---|---|
| id | uuid | no | PK |
| email | varchar(254) | no | UNIQUE, CHECK lower case |
| full_name | varchar(80) | no | shown next to status changes |
| password_hash | varchar(255) | yes | Argon2id. Null until the member has chosen a password |
| setup_token_hash | varchar(64) | yes | UNIQUE. SHA-256 of the token in the one-time link |
| setup_expires_at | timestamptz | yes | CHECK: set exactly when `setup_token_hash` is |
| is_active | boolean | no | default true. False after `disable-member` |
| failed_sign_ins | integer | no | default 0. Wrong passwords since the last success or lock |
| locked_until | timestamptz | yes | |
| last_sign_in_at | timestamptz | yes | |

Members are disabled, not deleted, so that their name stays with the changes they made. Use one personal address for each member: if a shared one passes to a successor, the old name appears next to the successor's changes. When a former member asks for it, delete the row by hand (`DELETE FROM team_members WHERE email = '…'`): the changes keep their status and time and lose the name.

### team_sessions
| Column | Type | Null | Notes |
|---|---|---|---|
| id | uuid | no | PK |
| team_member_id | uuid | no | FK → team_members.id ON DELETE CASCADE, indexed |
| token_hash | varchar(64) | no | UNIQUE. SHA-256 of the token in the cookie |
| expires_at | timestamptz | no | 12 hours after signing in |

Rows go when the member signs out, chooses a new password, gets a new password link or is disabled, and when anyone signs in or chooses a password in the same browser. The next sign-in of anyone removes expired ones.

## Migrations
Run them as a step of their own before the new version starts: `docker compose run --rm migrate` on the server, `uv run alembic upgrade head` in development. The API never migrates by itself, and the version that is still running must be able to work with the result (ADR-0006). A migration gives up after waiting 5 seconds for a lock.

| Revision | Date | Summary | Deploy notes |
|---|---|---|---|
| `1efad95dc6a5` | 2026-12-30 | the three tables | needs an empty database; `downgrade` drops all three and refuses while there are enquiries |

## Retention & corrections
- `python -m app.cli purge-enquiries` deletes enquiries older than `ENQUIRY_RETENTION_DAYS` (default 365, at least 90). It runs every night.
- `python -m app.cli delete-enquiries` deletes the enquiries of one person on request. The log keeps the deleted ids. After a backup was restored, repeat the deletions with `delete-enquiries --id <id> …`.
- Corrections by hand must keep the email in lower case and the phone number without spaces. The CHECK constraints refuse anything else, because search relies on it.
- Backups and restoring: `docs/RUNBOOK.md`.
