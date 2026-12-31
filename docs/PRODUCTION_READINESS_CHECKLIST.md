# Production readiness checklist — InstaViv AI

Run the `production-readiness` skill to audit the repo against this list. Mark items with evidence (file, command output, or link). Items that cannot be verified from the repo need a human sign-off.

## Verdict of 2026-12-31: ready for the trial run, not yet for the launch
Everything that can be built and tested on a development computer is done. What is missing needs the owner or the real server:

| Before | Missing | Who |
|---|---|---|
| Trial run | DNS names for the team page and the trial, Docker on the server | Owner |
| Trial run | second place for the backups, uptime monitor, names of the team members | Owner |
| Launch | answers in `docs/CONTENT_TO_CONFIRM.md`, or the decision to start with "Ask us" | Owner |
| Launch | legal check of consent text, privacy page and retention period | Owner, lawyer |
| Launch | trial run on real phones, also inside the Instagram app; restore drill on the server | Whoever installs it |

**[x]** proven, with the evidence · **[ ]** open, with what is missing. Commands are listed at the end.

## Security
- [x] No secrets in the repository or its history (gitleaks clean); `.env*` ignored, `.env.example` complete — gitleaks finds nothing, neither before each commit nor in CI, which scans the whole history on every push
- [x] Passwords hashed with Argon2id/bcrypt; session/JWT settings reviewed (lifetimes, cookie flags, rotation) — Argon2id, random session tokens stored as a hash, 12 hours, `__Host-` cookie (`core/security.py`, `test_sign_in.py`, `test_team_access.py`)
- [x] Every non-public endpoint requires auth; object-level authorization tested (user A ≠ user B) — `test_openapi.py` fails when a new address is open to everybody. Enquiries belong to the whole team (ADR-0005), so there is no "user B"
- [x] Input validated on all endpoints (Pydantic `extra="forbid"`); no raw SQL with interpolation — `schemas/`, `test_enquiry_schema.py`; all queries in `repositories/` use bound values
- [x] Rate limiting on auth and expensive endpoints — Nginx: enquiries, sign-in, password links; counted in `stack.sh check`
- [x] CORS allow-list set; CSRF protection for cookie auth; security headers (CSP, HSTS, nosniff, Referrer-Policy, frame-ancestors) — CORS stays off, `Origin` must be the team page, `SameSite=Strict`; headers in `next.config.ts`, `proxy.ts` and Nginx, asked for in `stack.sh check`
- [ ] HTTPS only, HTTP→HTTPS redirect, valid certificates with auto-renewal — configuration ready and tested with test certificates. **Missing:** the real ones (runbook, sections 1 and 8)
- [x] Debug off in production; OpenAPI `/docs` disabled or protected in production — `test_docs_are_off_in_production`; production is the default when `ENVIRONMENT` is missing
- [x] Dependency audits clean (no unresolved high/critical); lockfiles committed — `pip-audit` and `npm audit`: 0 known problems, here and in CI
- [x] Containers run as non-root; base images pinned; no secrets in images — users `app` and `nextjs`, files belong to root, no capabilities, memory limits. Base images are pinned to a version, not to a digest
- [x] `docs/SECURITY.md` threat model current; `security-reviewer` run on auth/permissions code — five times on 2026-12-31, the last two only on the fixes of the round before

## Reliability
- [x] `/health` and `/ready` endpoints; Docker and orchestrator health checks configured — `/ready` also fails when a migration was forgotten, and then the update stops with an error (tried)
- [x] Timeouts on all outbound calls; retries with backoff only for idempotent operations — the API calls nobody. The browser gives up after 20 seconds, the database after 15
- [x] Idempotency for payment/order/message creation — `Idempotency-Key` for enquiries, also with two requests at the same moment (`test_enquiry_submission.py`)
- [x] Graceful shutdown (lifespan); DB connection pool sized and `pool_pre_ping` on — `factory.py`, `core/database.py` (5 connections, 10 at most)
- [x] Background jobs (if any) retry safely and have a dead-letter/alerting path — one nightly job. It stops at the first problem, deletes nothing until the backup is safe, and the missing report is the alarm (`nightly.test.sh`)
- [x] Single Alembic head; migrations reversible or documented; zero-downtime patterns used for live tables — one revision, tested in both directions; going back refuses while there are enquiries

## Observability
- [x] Structured JSON logs with `request_id`; no secrets/PII in logs — `test_app.py`, `test_logging.py`; Nginx writes the same id into its log
- [ ] Error tracking configured for backend and frontend (e.g. Sentry) with release tags — **not chosen.** Errors of the API are in the server's journal (runbook, section 4). Errors in a visitor's browser are not reported anywhere. It would be a new recipient of data, so the owner decides
- [ ] Metrics/dashboards for request rate, error rate, latency, DB health — **left out on purpose:** one small server and a few enquiries a day. Uptime monitor and logs come first, look at it again after the first campaign
- [ ] Alerts defined with owners (see `docs/RUNBOOK.md`); uptime monitoring on the public URL — defined in section 8. **Missing:** the monitor and the name of the person it calls
- [x] Audit log for security-relevant events — sign-in, failed sign-in, lock, sign-out, password, status change, download, deletion, refused origin

## Performance
- [x] Indexes exist for hot queries (checked with `EXPLAIN ANALYZE`); no N+1 on main pages — with 50,000 enquiries: list under 6 ms, search 33 ms. The colleague's name comes with the same query
- [x] All list endpoints paginated with max page size — 100, search 50
- [x] Frontend: images optimized (`next/image`), bundle size reviewed, Core Web Vitals acceptable on key pages — imitated slow phone (slow 4G, processor four times slower): main content after 1.1 to 2.2 seconds, nothing jumps (CLS 0.000 to 0.002). First page 345 KB, in Hindi 605 KB because of the font; `speed.spec.ts` sets a limit
- [x] Caching strategy defined; no cross-user caching of private data — `docs/ARCHITECTURE.md`; answers for the team are `no-store`
- [x] Load test of the main flows at expected peak × 2 (or documented decision to skip) — on the development computer. 50 visitors per second (the assumed peak): complete page within 172 ms for 95 %. 100 per second: within 2.8 seconds, no failed request. 30 enquiries per second: within 62 ms

## Data
- [ ] Automated backups, encrypted, with retention policy — the job is ready and tested. **Missing:** the second place, and its installation on the server (runbook, section 6)
- [ ] Restore tested and dated in `docs/RUNBOOK.md` — done on the development computer. **Missing:** the drill on the server
- [x] Data retention and deletion (user account deletion) implemented as required (GDPR etc.) — nightly after 12 months, and `delete-enquiries` on request (`test_commands.py`)
- [x] Separate databases/credentials per environment; least-privilege DB user for the app — trial and real site have their own database; role `app` owns one database and nothing else, asked for in `stack.sh check`

## CI/CD & process
- [x] CI runs lint, type checks, unit + integration tests, audits, secret scan, image build on every PR — `.github/workflows/ci.yml`, also browser tests, backup and restore with the production images. All six jobs passed on GitHub on 2026-12-31
- [ ] Branch protection on `main`: PR review + green CI required — **missing:** a setting in GitHub (Settings, Branches), which only the owner of the repository can make
- [x] Reproducible builds; images tagged by git SHA; deploy process documented and rehearsed — images are named by `RELEASE`, a date the operator chooses (ADR-0006); the installation from the runbook was rehearsed on an empty Ubuntu 24.04
- [x] Rollback procedure documented and tested — runbook, section 5: back to the previous images in a few seconds, tried with the production images. The old page stays in place as a second way back
- [ ] Staging environment mirrors production configuration — **missing:** the trial run on the server, with the same files and its own database (runbook, section 2)

## Documentation
- [x] `CLAUDE.md` placeholders filled; commands accurate — the browser tests also need `bash deploy/test/stack.sh up` first (`README.md`)
- [x] `docs/ARCHITECTURE.md`, `API_SPECIFICATION.md`, `DATABASE_SCHEMA.md` current
- [x] ADRs for major decisions; `RUNBOOK.md` covers deploy, rollback, backups, incidents — ADR-0001 to 0006
- [ ] Legal pages (privacy policy, terms) if collecting user data — the privacy page describes what the software does. **Missing:** a legal check

## Commands run on 2026-12-31
| Command | Result |
|---|---|
| `uv run pytest --cov=app` | 224 passed, 99 % coverage |
| `uv run ruff check .`, `ruff format --check .`, `mypy app tests`, `uv lock --check` | no findings |
| `npm test -- --run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .` | 341 passed, no findings |
| `bash deploy/test/stack.sh up`, `npx playwright test` | 249 passed, 11 skipped (they apply to another screen size or browser). In Chrome as phone and desktop, in Safari's engine as iPhone. After the fixes of the last round, the tests of the team page and the enrolment again: all passed |
| `bash deploy/test/stack.sh check` | 75 checks passed |
| `bash deploy/test/stack.sh backup`, `bash deploy/test/nightly.test.sh` | passed, all rows restored |
| `pip-audit`, `npm audit --audit-level=high` | 0 known problems |
| `pre-commit run --all-files` on a fresh copy, with gitleaks | passed, no file changed |
| ShellCheck on `deploy/`, actionlint on `.github/workflows` | no findings |
| `docker compose up --build` as in `README.md`, then one enquiry and one new team member | works |

## Sign-off
| Area | Owner | Date | Notes |
|---|---|---|---|
| Security | | | |
| Reliability/Ops | | | |
| Product | | | |
