# Architecture — InstaViv AI

> Keep this document current. It is imported into every Claude Code session via `CLAUDE.md`,
> so keep it concise (aim for < 150 lines) and link out to ADRs for the reasoning behind decisions.

## 1. System context
A public website in several languages that helps visitors choose one of five AI courses and send an enquiry. Enquiries are stored in our own database. The InstaViv team follows them up on a private page with its own hostname.

```
[Visitor] ──HTTPS──> [Nginx, public hostname] ──/──────────────────> [Next.js web :3000]   static pages
                                              └─POST /api/v1/enquiries─> [FastAPI api :8000] ──> [PostgreSQL :5432]
[Team member] ─HTTPS─> [Nginx, team hostname] ──/team, /_next/──> web
                                              └─/api/v1/──> api (session cookie)
[Visitor] ──> Google Analytics 4 / Tag Manager (public pages only, on the real site address, ids set at build)
```

Local development has no Nginx: Next.js passes `/api/*` on to the API (`API_URL`, by default port 8000 on this computer), and public and team pages share one address. The production web image is built without `API_URL`, so Nginx is the only way to the API. The browser always talks to one origin, so CORS stays off. The API makes no outgoing requests.

## 2. Containers / components
| Component | Tech | Responsibility | Owner dir |
|---|---|---|---|
| Web | Next.js 16 (App Router), TypeScript, Tailwind 4 | Public pages, course finder, activities, enquiry form, team page | `frontend/` |
| API | FastAPI, Pydantic v2 | Store enquiries; sign-in; list, find, status and export for the team | `backend/app/` |
| Database | PostgreSQL 16 | The only copy of enquiries, team accounts and sessions | `backend/alembic/` |
| Commands | `python -m app.cli` | Team accounts and their one-time password links, deletion on request, nightly purge | `backend/app/cli.py` |

## 3. Backend layering
`api/v1 (routers) → services (business rules + authorization + transactions) → repositories (queries) → models`
Cross-cutting: `core/` (config, security, database, logging, exception handlers, request ids). See `.claude/rules/backend.md`.

## 4. Key flows
### Authentication (ADR-0005)
Team members only. `POST /api/v1/sessions` checks the password (Argon2id) and sets a random token in a `__Host-` cookie; the database keeps its hash for 12 hours. Five wrong passwords lock the account for 15 minutes. A command on the server creates the account and prints a one-time link, where the member chooses the password (`POST /api/v1/passwords`). Requests that change something, sign in or search must carry the team address (`TEAM_URL`) as `Origin`.

### Enquiry
1. The visitor opens `/enroll?course=<slug>` from a course page, the finder or a campaign link. The form shows price, syllabus and suitability notes before it asks for contact details.
2. The browser validates for convenience and sends `POST /api/v1/enquiries` with an `Idempotency-Key`. A retry keeps the key; changed data gets a new one.
3. Nginx applies the per-address limit. The API validates again, stores one row and returns `201`. The visitor sees the confirmation and `generate_lead` fires. If it cannot be stored, the visitor is told so.
4. The team page lists enquiries newest first. A team member filters by course and status, finds a person by phone, email or name, changes the status (`new`, `contacted`, `enrolled`, `closed`) and can download the list as CSV. If a colleague changed the status in the meantime, the API answers `409` and the page shows the change.

### Course finder and activities
Pure functions in `frontend/src/lib`, no network. The finder implements the decision table in the requirement.

## 5. Data
- `enquiries`: contact details, course, language, consent, campaign and follow-up status. All team members see all enquiries.
- `team_members`, `team_sessions`: accounts and sign-ins.
- Course copy lives in typed files in `frontend/src/content`. The list of course slugs is owned by the API schema and shared with the frontend through generated types.
- Enquiries are deleted after `ENQUIRY_RETENTION_DAYS`. Details: `docs/DATABASE_SCHEMA.md`.

## 6. Cross-cutting concerns
| Concern | Approach |
|---|---|
| Authorization | Services require a signed-in team member for every read or change of an enquiry. The only public write is creating one |
| Validation | Pydantic (API, authoritative), zod (web, convenience) |
| Errors | Domain exceptions → central handlers → standard error envelope |
| Logging | Structured JSON with `request_id`, kept in the server's journal. Never contains contact details; neither do URLs. Database errors are logged as class, SQLSTATE and constraint only, because their text can contain submitted values |
| Config | Environment variables via pydantic-settings; `.env.example` documents them |
| Languages | Path segment, typed content, English unprefixed. ADR-0003. The team page is English only |
| Web security | Public pages: allow-list CSP. Team page: strict nonce CSP, no third parties, own hostname. ADR-0004, ADR-0005 |
| Caching | Public pages are prerendered at build and `ensureStatic` keeps them so. Nginx keeps scripts, styles and fonts. Team responses are `no-store` |
| Live data | TanStack Query, on the team page only. Public pages load no data |
| Page state | Next.js keeps up to three visited pages alive in the browser (ADR-0004). Forms and menus reset themselves on purpose. What a visitor has typed but not sent stays in the memory of the page, for all languages, and is never stored. The team page asks who is signed in every minute and whenever a member returns to it, its tabs tell each other about signing in and out, it forgets all enquiries when the session ends, and it hides them when nobody could say for 15 minutes who is signed in, or when it comes back after more than 12 hours |
| Slow phones | A page can be read one to three seconds before its scripts are ready. Links, the menu and the first answer in the finder work in that time too. What an early tap leaves behind in the address (campaign, chosen course) is taken from the page before (`lib/page-before.ts`) |
| Rate limiting | Nginx only, because it sees the visitor's real address. Counted per connection, also with IPv6 |
| Unconfirmed facts | `Fact<T>` and permission types make them impossible to publish by accident |
| Observability | Health endpoints and JSON logs. Error tracking is not chosen yet (roadmap) |

## 7. Deployment
Docker images for web and API, plus PostgreSQL, run with docker compose behind the existing Nginx on the Ubuntu server that serves the static page today (ADR-0006). An update has three steps: build the images, bring the database up to date while the old version keeps running, restart. Nginx has an allow-list for each hostname. Public: the public pages, `POST /api/v1/enquiries` and `/api/ready`. Team: `/team`, `/_next/` and `/api/v1/` without sending enquiries. The website runs in a network of its own, without a way to the API or the database. The site address and analytics ids are fixed when the web image is built (build arguments). A nightly job backs up the database, copies the backup encrypted to another machine, removes old backups and old enquiries, and reports success to the uptime monitor. The old static folder stays in place as the rollback. See `docs/RUNBOOK.md`.

## 8. Quality attributes & constraints
- Expected load: campaign spikes from Instagram, assumed below 50 page views per second and a few enquiries per minute. Real figures are not known yet; check GA4.
- Availability target: 99.5%. Latency target: LCP under 2.5 s on a mid-range phone, enquiry response p95 under 300 ms.
- Compliance: personal data of people in India (DPDP Act). Consent wording and retention period need legal review.

## 9. Decisions
See `docs/adr/`. Key ones:
- [ADR-0001](adr/0001-tech-stack.md) — Technology stack
- [ADR-0002](adr/0002-store-enquiries-in-our-database.md) — Enquiries in our own database, private page for the team
- [ADR-0003](adr/0003-localised-static-pages.md) — Languages as static pages with typed content
- [ADR-0004](adr/0004-static-pages-with-allow-list-csp.md) — Static public pages with an allow-list CSP, nonces on the team page
- [ADR-0005](adr/0005-team-sign-in-with-server-side-sessions.md) — Team sign-in with server-side sessions, on its own hostname
- [ADR-0006](adr/0006-run-on-one-server-with-docker-compose.md) — One server with Docker Compose, database step on its own
