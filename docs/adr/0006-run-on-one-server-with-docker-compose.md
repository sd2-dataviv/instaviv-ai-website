# 0006. Run on one server with Docker Compose

- **Status:** Accepted (Docker on the server approved by the owner with the plan, 2026-12-30; details settled during the build)
- **Date:** 2026-12-31
- **Deciders:** Product owner, engineering

## Context
Today an Ubuntu server with Nginx serves one static file. The new site needs three programs: website, API and database. Expected load is small (campaign spikes below 50 page views per second, a few enquiries per minute), availability of 99.5% is enough, and nobody looks after the server full time. Enquiries are personal data and exist nowhere else.

## Options considered
1. **Docker Compose on the server that is already there**
   - Pros: no new provider, contract or monthly bill; enquiries stay with us; the tests run the same images behind the same Nginx files; the way back is the previous image.
   - Cons: one machine is a single point of failure; we care for backups and updates ourselves.
2. **Managed hosting for the website and the API, managed PostgreSQL**
   - Pros: backups and updates without interruption are included.
   - Cons: two or three more companies between visitor and team, one of them holding personal data; monthly cost; more accounts for the owner to keep safe.
3. **Programs directly on the server (systemd, Node, Python, PostgreSQL from Ubuntu)**
   - Pros: no Docker.
   - Cons: the server's versions differ from those we test; going back means building the old version again.

## Decision
Option 1, because it adds the least to what the owner already runs and pays for. In detail:

- **Images are built on the server and tagged with `RELEASE`.** No registry: with one server it would only be one more account. Two versions are kept, so the way back takes seconds.
- **The database step runs on its own, before anything restarts** (`docker compose run --rm migrate`). We measured the alternative, a step that every start waits for: when it failed, and also on a plain way back to the old version, the whole site stayed down, although the pages need no database. On its own, a failed step changes nothing for visitors, and a restart takes 2 to 3 seconds. This needs every migration to work with the version that is still running (`.claude/rules/database.md`).
- **PostgreSQL runs beside it, without an open port.** The API signs in with a role that owns this one database and nothing else, not as the administrator. We did not split that role further into one for migrations and one for the running API: it would add a second password for little, because the running API has to read and delete enquiries anyway. A nightly encrypted dump goes to a second machine.
- **The website runs in a network of its own**, so a flaw in it leads neither to the database nor around Nginx to the API.
- **Only Nginx limits requests.** It is the only part that sees the visitor's real address. It also keeps the scripts, styles and fonts, ready compressed. Without that, the website compressed them again for every visitor: 78 ms of processor time each instead of 14 ms.

## Consequences
- Positive: one place to look, one way to start, and the browser tests cover what really runs.
- Negative: if the server is lost, the site is away until a new one is set up from the runbook, and enquiries since the last nightly dump are gone. Continuous archiving would close that gap, but it is one more thing to watch.
- Negative: visitors get an error page for 2 to 3 seconds during an update. Update when few people are around.
- Negative: building needs memory. Images can also be built elsewhere and copied (`docs/RUNBOOK.md`).
- Look at this again when a second server, several updates a day, or too many enquiries to lose a day of them come up. Sessions are in the database already; request limits, images and the nightly job would need work.
