---
name: production-readiness
description: Audit the repository against docs/PRODUCTION_READINESS_CHECKLIST.md — security, reliability, observability, performance, data/backups, CI/CD, and documentation — by inspecting real code and config, then report gaps with evidence and a prioritized fix list. Use before a first launch, a major release, or when asked "is this ready for production?".
---

# Production readiness audit

## Procedure
1. Read `docs/PRODUCTION_READINESS_CHECKLIST.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, `docs/RUNBOOK.md`.
2. For **each** checklist item, find evidence in the repo — code, config, CI workflow, Dockerfiles, compose, Nginx config, docs. Useful probes:
   - Secrets: `git grep -nIE "(api[_-]?key|secret|password|token)\s*[:=]\s*['\"][^'\"]{8,}"`, check `.gitignore` covers `.env`.
   - Debug/config: FastAPI `debug`, `docs_url` exposure policy, CORS origins, `NODE_ENV`, Next.js security headers.
   - Health: `/health` and `/ready` routes; Docker `HEALTHCHECK`; compose healthchecks.
   - Errors/logging: central exception handlers, structured logging, request IDs, error tracking (e.g. Sentry) configured.
   - DB: migrations at single head, backups documented, connection pool settings, indexes for hot queries.
   - CI: `.github/workflows/ci.yml` runs lint, types, tests, audits, image build; branch protection noted in docs.
   - Containers: non-root user, pinned base images, no secrets in build args, `.dockerignore`.
3. Run what can be run locally and safely: test suites, linters, type checks, `pip-audit`, `npm audit --audit-level=high`, `docker compose config`. Record actual results. Never run anything against production.
4. Classify each item: **PASS** (with evidence), **FAIL** (with evidence), **PARTIAL**, or **UNKNOWN** (cannot be verified from the repo — e.g. backups configured in the cloud console; say what the user must confirm).

## Report format
```
## Readiness verdict
READY | READY WITH RISKS | NOT READY — <rationale>

## Blockers (must fix before launch)
1. <item> — evidence: <file:line / command output> — fix: <specific action>

## High-priority gaps
...

## Checklist results
| Area | Item | Status | Evidence |
|---|---|---|---|

## Needs human confirmation
- <items not verifiable from the repo>

## Commands run
$ <command> → <result>
```
Offer to fix the blockers, but do not change code during the audit unless asked.
