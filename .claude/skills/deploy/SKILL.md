---
name: deploy
description: Deployment workflow and checklist for the Docker-based stack — pre-deploy verification, image build, environment validation, database migrations, Nginx/HTTPS, health checks, smoke tests and rollback. Use when preparing, performing or reviewing a deployment, or when writing deployment configuration. Never deploys to a real environment without explicit user confirmation.
disable-model-invocation: true
---

# Deploy

Deployment is outward-facing and hard to reverse. **Confirm with the user before any step that touches a real server, registry, DNS, or production database.** Prefer producing commands/config for the user to run unless they explicitly ask you to execute.

## 1. Pre-deploy gate
- [ ] CI is green on the commit being deployed (lint, types, tests, audits, image build).
- [ ] `production-readiness` blockers resolved (run the skill for first launches/major releases).
- [ ] Migrations reviewed: reversible? locking risk? Is deploy ordering required (expand → code → contract)?
- [ ] New environment variables added to the target environment and documented in `.env.example`.
- [ ] Release notes / changelog drafted; rollback plan written down (previous image tag, migration downgrade or forward-fix).
- [ ] Backup taken or verified recent before schema-changing deploys.

## 2. Build & publish images
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
docker tag <app>-api:latest <registry>/<app>-api:<git-sha>
docker push <registry>/<app>-api:<git-sha>
```
- Tag images with the git SHA (immutable); never deploy `latest` alone.
- Images: non-root user, pinned base, multi-stage, no secrets in layers.

## 3. Configure the environment
- Secrets from the platform's secret store or a root-owned `.env` on the host with `chmod 600` — never committed.
- Validate config: the backend fails fast at startup on missing settings; run `docker compose config` to check interpolation.

## 4. Migrate
- Run migrations as a one-off job before (expand) or after (contract) switching traffic, per the plan:
  `docker compose run --rm api alembic upgrade head`
- Watch for lock waits; abort if a migration blocks beyond the agreed window.

## 5. Release
- Start new containers; rely on healthchecks (`/health`, `/ready`) before routing traffic.
- Nginx: reverse proxy to `web` (Next.js) and `/api` to `api`; TLS via Let's Encrypt (certbot) or the load balancer; HTTP→HTTPS redirect; HSTS; gzip/brotli; sensible `client_max_body_size`; proxy timeouts; forward `X-Request-ID`, `X-Forwarded-*`. See [nginx.conf.example](nginx.conf.example).

## 6. Verify
- Smoke tests: `/health`, `/ready`, login, one core read and write flow, a page render.
- Watch error rates, latency and logs for 15–30 minutes (error tracker, dashboards).

## 7. Rollback
- App: redeploy the previous image tag.
- DB: prefer forward fixes; use `alembic downgrade` only if the downgrade is known safe and no new data depends on the change.
- Record the incident/learning in `docs/RUNBOOK.md`.

## Report
List what was deployed (image tags, migration revisions), checks performed with results, and anything left for the user to do.
