# InstaViv AI website

Website for five AI courses for children, young adults and non-technical adults, in English and Hindi: course pages, a course finder, small activities and an enquiry form. Enquiries go to our own database, and the team follows them up on a private page.

## Start it on your computer
You need [Docker](https://docs.docker.com/get-started/get-docker/).
```bash
docker compose up --build
```
- Website: http://localhost:3000
- Team page: http://localhost:3000/team. Create the first account in a second terminal and open the link that it prints:
  ```bash
  docker compose exec api python -m app.cli add-member you@example.com "Your Name"
  ```

Nothing here reaches the live site, its Google script or its statistics.

### While changing code
The database stays in Docker. API and website run directly and update themselves after every change. You also need [uv](https://docs.astral.sh/uv/) and Node.js 22 or newer.
```bash
cp .env.example .env
docker compose up -d db
cd backend  && uv sync && uv run alembic upgrade head && uv run uvicorn app.main:app --reload
cd frontend && npm ci  && npm run dev          # in a second terminal
```

## Check it
| What | Command |
|---|---|
| API: tests, style, types | `cd backend && uv run pytest && uv run ruff check . && uv run mypy app tests` |
| Website: tests, style, types | `cd frontend && npm test -- --run && npm run lint && npm run typecheck` |
| Production images behind Nginx | `bash deploy/test/stack.sh up`, then `cd frontend && npx playwright test`, then `bash deploy/test/stack.sh backup` and `check`. The first time, `npx playwright install chromium webkit` gets the browsers: Chrome, and the engine of Safari and all iPhones |

## Where to find what
| I want to … | Read |
|---|---|
| change a price, a text, a photo or a language | [frontend/README.md](frontend/README.md) |
| see what still needs an answer before the launch | [docs/CONTENT_TO_CONFIRM.md](docs/CONTENT_TO_CONFIRM.md) |
| install, update, back up or repair the site on the server | [docs/RUNBOOK.md](docs/RUNBOOK.md) |
| understand how it is built, and why | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/adr](docs/adr) |
| use or change the API or the database | [docs/API_SPECIFICATION.md](docs/API_SPECIFICATION.md), [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) |
| know what was agreed | [docs/requirements/website-redesign.md](docs/requirements/website-redesign.md), [docs/plans](docs/plans) |
| work here with Claude Code | [CLAUDE.md](CLAUDE.md) |
