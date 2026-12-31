# Plan: InstaViv AI website redesign

- **Date:** 2026-12-30
- **Status:** Approved by the product owner on 2026-12-30, including the six choices under "Assumptions". Revised the same day, before approval: the owner ruled out Google Apps Script, so enquiries stay in our database and the team works them on a private page. Two architecture reviews done (approve with changes; all changes included, see the end)
- **Related:** [requirement](../requirements/website-redesign.md), ADR-0001 to ADR-0006, `InstaViv_AI_Website_Redesign_Proposal.docx`

## Context
The live site is one static page selling 12 technical courses. It loses enquiries when a Google script fails, is invisible to search engines, and speaks to engineers. This plan replaces it with a fast, multi-page site for children, young adults and non-technical adults, stores every enquiry in the site's own database, and gives the team a private page to follow them up. Analytics and existing links keep working.

## Scope
**In**
- Pages: Home, Courses, five course pages, AI for Young Adults, Find my course, How it works, AI Labs, FAQ, Enrol, Privacy, 404.
- Course finder, five small interactive activities, scripted example of the learning assistant, language switch.
- Enquiry API with storage and consent.
- Private team page: sign in, list of enquiries, filter, find a person, status, download as CSV.
- SEO, analytics with campaign source, security headers, Docker images, production compose file and Nginx config, nightly backup and clean-up job, runbook.

**Out**
- Google Apps Script. The old page keeps using it until the switch; the new site never contacts it. Enquiries already collected through it are not imported.
- Email or WhatsApp alerts for new enquiries, notes on an enquiry, assigning it to a person, managing team accounts on a web page, password reset by email.
- Learner accounts, the learning platform, payments, a live chatbot, and the production deployment itself.

## Assumptions & open questions
Confirmed by the owner at approval:
- The private team page replaces the Google Apps Script. The brief asks for "lead management", and without the script the team has no other way to see enquiries.
- Launch languages are English and Hindi. The team page is English only.
- The assistant is shown as a clearly labelled scripted example, as section 5 of the proposal asks.
- The five new courses replace the twelve on the old page.
- Enquiries are deleted 12 months after they arrive. The period is a setting, never below 90 days.
- The server that runs Nginx today can run Docker. If it cannot, the code stays the same and only task 15 changes (two system services plus PostgreSQL).

Unconfirmed course facts do not block the build. See `docs/CONTENT_TO_CONFIRM.md`.

## User flows
1. **Knows the audience:** Home → course card → course page → *Enrol in AI Beginner* → form with the course selected → confirmation.
2. **Does not know:** Home or Instagram link → *Find my course* → one or two questions → recommended course → as above. Young adults can also compare the three levels.
3. **Wants to try first:** course page → example activity → *Enrol*.
4. **Institution:** AI Labs → call, email or WhatsApp.
5. **Team member:** team page → sign in → newest enquiries first → call the person → set the status to *Contacted* → sign out. Someone calls back → find them by phone, email or name.
6. **New team member:** one-time link from the operator → choose a password → sign in.

Error states, public: field errors on blur and on submit; offline, timeout, too many requests and server error each say that the enquiry was not sent, keep the typed text and offer phone, email and WhatsApp. Unknown course in a link → "Not sure yet". Unknown page → 404 with links to the courses and the finder.
Error states, team page: loading, no enquiries yet, no match for the filter, could not load (try again), status not saved (the old value returns), status changed by a colleague in the meantime (shows what and by whom), session ended (sign in again, same filter), password link used or expired (ask for a new one).

## API contract
| Method | Path | Auth / who | Request | Response | Errors |
|---|---|---|---|---|---|
| POST | `/api/v1/enquiries` | public | `EnquiryCreate`, header `Idempotency-Key: <uuid>` | 201 `EnquiryReceipt {id, course, received_at}` | 409 key reused with different data, 422, 429 with `Retry-After` (sent by Nginx), 503 when it could not be stored |
| GET | `/api/v1/enquiries` | team member | `status`, `course`, `limit` (≤100), `cursor` | 200 `{items: EnquiryRead[], next_cursor, new_count}` | 401, 422 |
| POST | `/api/v1/enquiries/search` | team member | `{text}` (phone, email or name) | 200 `{items: EnquiryRead[]}`, at most 50 | 401, 403 other origin, 422 |
| PATCH | `/api/v1/enquiries/{id}` | team member | `{status, expected_status}` | 200 `EnquiryRead` | 401, 403 other origin, 404, 409 changed by a colleague, 422 |
| GET | `/api/v1/enquiries/export` | team member | `status`, `course` | 200 CSV file | 401, 422 |
| POST | `/api/v1/sessions` | public, limited | `{email, password}` | 200 `TeamMemberRead {full_name, email}`, sets the session cookie | 401 (one message for every cause), 403 other origin, 422, 429 |
| GET | `/api/v1/sessions/current` | team member | — | 200 `TeamMemberRead` | 401 |
| DELETE | `/api/v1/sessions/current` | team member | — | 204, cookie removed | 401, 403 other origin |
| POST | `/api/v1/passwords` | holder of a one-time link, limited | `{token, password}` | 204 | 400 (one message for unknown, used or expired), 403 other origin, 422, 429 |
| GET | `/health`, `/ready` | internal. Nginx offers `/ready` as `/api/ready` for an uptime monitor | — | 200 | 503 from `/ready` when the database is unreachable |

`EnquiryCreate`: `name` (2–80, letters in any script), `email` (≤120), `phone` (10–15 digits), `course` (five slugs or `not-sure`), `preferred_language` (`en`, `hi`, `other`), `consent` (must be true), `consent_version` (which wording the visitor saw), `page` (cut at 2048), `utm_source|medium|campaign|term|content` (optional, cut at 200), `website` (hidden trap). Unknown fields are rejected. The name, email and phone rules match the live form, and nothing the visitor cannot see or fix can cause a rejection, so nobody who can enquire today is turned away.

- Same key and same data returns the original 201. The browser keeps the key for a retry and makes a new one when the visitor changes anything, so 409 never reaches a visitor.
- A filled `website` returns a normal-looking 201 and stores nothing.
- `EnquiryRead`: `id`, `name`, `email`, `phone`, `course`, `preferred_language`, `status`, `status_changed_at`, `status_changed_by` (name), `page`, the five `utm_*`, `received_at`.
- `status` is `new`, `contacted`, `enrolled` or `closed`. The browser sends the status the member saw as `expected_status`, so two members cannot overwrite each other unnoticed.
- Filters are the only values in team URLs. The text to find someone travels in the request body, so no contact detail ends up in a server log. Phone numbers are compared by their last ten digits.
- CSV: the fields of `EnquiryRead`, UTF-8 with a byte order mark so that Excel shows Hindi names, times in Indian time (named in the header), phone numbers in groups without `+` so that a spreadsheet keeps them as text.
- Every team response carries `Cache-Control: no-store`.

**Commands on the server** (`python -m app.cli …`): `add-member`, `reset-password`, `list-members`, `disable-member`, `enable-member`, `unlock-member`, `delete-enquiries`, `purge-enquiries`.
- `add-member` and `reset-password` print a one-time link, valid for 24 hours, where the member chooses the password. The operator never knows it. The token stands after `#`, so it reaches no server log. There is no default account.
- `delete-enquiries` asks for a phone or email, shows all matches (a parent may have enquired for two children) and deletes them after confirmation.

## Data model & migration
- `enquiries`: `id` uuid PK; `idempotency_key` uuid UNIQUE; `name`, `email`, `phone` (stored without spaces); `course` CHECK; `preferred_language` CHECK; `consent_version`, `consented_at`; `page_url`; five nullable `utm_*`; `status` CHECK default `new`; `status_changed_at`; `status_changed_by` FK `team_members` ON DELETE SET NULL; `created_at`, `updated_at`.
- `team_members`: `id` uuid PK; `email` UNIQUE, lower case (CHECK); `full_name`; `password_hash` (null until chosen); `setup_token_hash` UNIQUE and `setup_expires_at`, both nullable; `is_active`; `failed_sign_ins`; `locked_until`; `last_sign_in_at`; `created_at`, `updated_at`.
- `team_sessions`: `id` uuid PK; `team_member_id` FK ON DELETE CASCADE; `token_hash` UNIQUE; `expires_at`; `created_at`, `updated_at`.

Indexes: `enquiries (created_at DESC, id DESC)` for the list; the two foreign keys. No others until a query needs one.
Migration: one initial revision, reversible. New database, so no zero-downtime concerns.

## Backend changes
- `core/`: `config.py` (fails at startup in production without `DATABASE_URL` or `TEAM_URL`, and with a retention below 90 days), `logging.py`, `middleware.py` (request id), `security.py` (Argon2id, session tokens), `exceptions.py`, `error_handlers.py`, `database.py`, `deps.py` (`get_db`, `get_current_member`).
- `api/v1/enquiries.py`, `api/v1/sessions.py` → `services/enquiries.py`, `services/sessions.py`, `services/members.py` → `repositories/enquiries.py`, `repositories/team.py` → `models/enquiry.py`, `models/team.py`. `cli.py` calls the services.
- **Sessions (ADR-0005):** random 256-bit token in a `__Host-` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`), stored only as a hash, valid for 12 hours. Sign-out ends one session; a new password or `disable-member` ends all of that member's sessions. Expired sessions are removed at the next sign-in.
- **Sign-in:** password checks run outside the event loop, two at a time, because they use much memory. Five wrong passwords lock the account for 15 minutes; open sessions continue. Unknown address, wrong password, disabled and locked accounts all get the same answer in about the same time. The answer mentions the 15-minute lock.
- **Database errors count as personal data**, because their text can contain the submitted values. The engine hides parameters, the log gets only the error class, SQLSTATE and constraint name, and PostgreSQL logs without detail lines.
- **Authorization:** the service requires a `TeamMember` argument for every read or change of an enquiry, so a router cannot forget it. All members have the same rights.
- Rate limits: Nginx only, because it sees the visitor's real address. Enquiries: 3 per minute with a burst of 30, high on purpose, because mobile networks in India put many people behind one address. Sign-in and password links: 5 per minute with a burst of 5. Both without queueing (`nodelay`), answered with our JSON error and `Retry-After`.
- No background task and no outgoing requests. `httpx` moves to the development dependencies and `respx` goes. `SECRET_KEY` and the token settings go too, because random session tokens need no signing key, and `CORS_ORIGINS`, because CORS stays off. `.env.example` and the CI workflow follow.

## Frontend changes
- **Routes:** `app/[locale]/…` prerendered for each language, with `ensureStatic = "navigation"` on that root layout so the build fails if a public page stops being static. English unprefixed by one `afterFiles` rewrite, `/en/*` redirected. One folder per course, not `[slug]`, so unknown addresses get a complete 404 page (ADR-0003). `sitemap`, `robots`, `manifest`, icons, share image.
- **Team page:** `app/team/` with its own root layout: no analytics, not indexed, rendered per request with a strict nonce policy from `proxy.ts` (ADR-0004). The HTML holds no enquiries; the browser fetches them after sign-in. Cards on a phone, table on a desktop, tap to call or email. TanStack Query loads the list; when a member returns from a call, the rows refresh in place and the list does not jump. `/team/password` is the page behind the one-time link.
- Both the routing and the strict policy were tried in a throwaway prototype on Next.js 16.5.3 before planning.
- **Content:** `content/<locale>/*.ts` typed against one shape. `content/facts.ts` holds `Fact<T>` values. `content/evidence.ts` holds lab photos and testimonials, each with a required permission record.
- **Design system:** tokens in `globals.css` from the proposal: purple `#7138B8`, teal `#008A8B`, ivory `#F9F5EF`, charcoal `#252525`, white. The proposal's teal is 4.19:1 on white, below the 4.5:1 needed for body text, so small teal text uses `#006B6C` (at least 5.2:1 on every background used). Plus Jakarta Sans, with a matching Devanagari face for Hindi.
- **Illustrations:** drawn as SVG components (rocket and books, seedling, idea and books, mountain and flag, laptop and plant), so they are sharp and small.
- **Interactive parts** (client components, everything else renders on the server): navigation menu, course finder, learning assistant example, enquiry form, team page, and one activity per course:
  | Course | Activity | What really runs in the browser |
  |---|---|---|
  | AI for Kids | What comes next? | pattern puzzles |
  | AI Beginner | Teach a computer to spot apples | nearest-neighbour classifier trained by the visitor's own labels |
  | AI Intermediate | Guess the next word | word-pair model built from a short story |
  | AI Advanced | Follow an agent step by step | small tool-using loop with real arithmetic, the visitor approves each step |
  | AI for Adults | Build a better prompt | prompt assembled from the visitor's choices |
- **Forms:** `react-hook-form` + `zodResolver` (framework standard). API types generated with `openapi-typescript`. Next.js keeps up to three visited pages alive, so the form is keyed by course and resets after a success; otherwise a parent enrolling a second child would see the first confirmation. The team page clears its data when it is left. Element ids come from `useId`.
- **Analytics:** GA4 and GTM load on public pages only, when their ids are set and the page runs on the real site address, so trial runs never reach the real reports. Events: `select_course`, `course_finder_start`, `course_finder_complete`, `generate_lead` (kept name). Campaign parameters are kept for the visit in `sessionStorage`.
- **Build settings:** the ids and the site address are fixed when the image is built. The Dockerfile takes them as build arguments, and the production compose file refuses to build without them. The `/api/*` rewrite exists only when `API_URL` is given, which only the development setup does. The production web image has no route to the API.
- **States:** public pages load no data, so they have no loading screens. `error.tsx` exists per language; `global-not-found.tsx` shows both languages.

**New dependencies and why:** `react-hook-form`, `@hookform/resolvers` (framework form standard); `@tanstack/react-query` (framework standard for live data, used on the team page only: paging, refresh, undoing a failed change); dev only: `openapi-typescript` (framework: generate API types), `@axe-core/playwright` (accessibility checks in E2E).

## Security considerations
| Threat | Control |
|---|---|
| Someone without an account reads enquiries | Every team endpoint needs a valid session and answers 401 without one; the page's HTML holds no data |
| A script on a public page (for example through Tag Manager) reads enquiries in a team member's browser | The team page and its API live on their own hostname, so such a script cannot read their answers. Each hostname has an allow-list in Nginx: the public one refuses `/team` and all of `/api/` except `POST /api/v1/enquiries` and `/api/ready`; the team one serves only `/team`, `/_next/` and `/api/v1/` |
| Password guessing | Argon2id, 12 characters or more, account lock, limit in Nginx, one answer for every cause |
| Shared or known passwords | Each member chooses their own through a one-time link; status changes and downloads name the member |
| Stolen session | `HttpOnly` cookie, 12 hours, only a hash in the database, sign-out and `disable-member` end it at once |
| Request forged by another site, including our public one | `Origin` must be the team address, JSON only, CORS off. `SameSite=Strict` helps against foreign sites only, because both hostnames count as the same site |
| Script hidden in a name or campaign value | Shown as text by React, strict nonce policy on the team page |
| Formula hidden in a name or campaign value (`=HYPERLINK(...)`) runs when the CSV is opened | Cells that start with `= + - @`, tab or line break get a leading `'` |
| Spam and floods | Hidden trap field, per-address limit and body size limit in Nginx, field length limits, unique idempotency key |
| Personal data in logs | Logs carry ids only; validation and database errors omit the submitted values; team URLs carry filters only |
| Personal data kept too long | `purge-enquiries` runs nightly; `delete-enquiries` for a visitor's request |
| Children's data | Form asks for the parent or guardian and says not to enter the child's details |

## Observability
- JSON logs: `enquiry_stored`, `enquiry_trap`, `sign_in`, `sign_in_failed`, `account_locked`, `sign_out`, `enquiry_status_changed`, `enquiries_exported` (who and how many), `password_set`, `enquiry_deleted`, `enquiries_purged`.
- In production the logs go to the server's journal, so they survive a deploy. Commands run with `docker compose run` and are logged there too, except the two that print a link: they run with `docker compose exec`, so the link stays on the operator's screen.
- An uptime monitor watches the public site, `/api/ready` (the database answers) and the nightly job, which reports each success and raises an alarm by staying silent.

## Tasks
Built in the order the brief asks for: design system and home page first (6, 7), then the course pages and the finder (8), then the enquiry path (1 to 5, 9, 10), because it carries the business value, then the rest (11 to 16).

- [x] 1. Backend skeleton: config, logging, errors, health, database, Alembic — `uv run pytest`, `/ready`
- [x] 2. Models and first migration — upgrade, downgrade, upgrade
- [x] 3. Public enquiry endpoint: repository, service, router — integration tests
- [x] 4. Sign-in: passwords, sessions, lock, one-time links, member commands — integration tests
- [x] 5. Team endpoints: list, search, status, export; delete and purge commands — integration tests
- [x] 6. Design tokens, fonts, layout, header, footer, illustrations — screenshots at 360, 768 and 1440 px
- [x] 7. Content model, English content, home page
- [x] 8. Course pages, young-adults page, course finder
- [x] 9. Enquiry form, generated API types, campaign capture, analytics
- [x] 10. Team page
- [x] 11. Remaining pages: How it works, AI Labs, FAQ, Privacy, 404
- [x] 12. Five activities and the learning assistant example
- [x] 13. Second language
- [x] 14. SEO files, security headers
- [x] 15. Docker images with build arguments, production compose, Nginx config for both hostnames, nightly job, runbook — tried locally with the real images behind Nginx
- [x] 16. Tests, reviewer agents, fixes, documentation

## Test plan
| Acceptance criterion | Level | Cases |
|---|---|---|
| 1, 2 hero and course groups | E2E | headline, both actions, five courses in three groups |
| 3 finder table | unit + E2E | all five rows, change of answer, start again |
| 4, 5 course page, unconfirmed facts | component | every section present; unconfirmed fact shows the ask text, confirmed shows the value |
| 6 claims only for young adults | unit | content check: Kids and Adults facts never set self-paced or assistant |
| 7 course carried to the form | E2E | from course page, from finder, unknown course; second enquiry for another course starts with a clean form |
| 8 stored and visible to the team | integration + E2E | an enquiry sent on the public form appears on the team page with course, language and campaign |
| 9 not stored | integration + component | database down → 503, form keeps the text, says it was not sent and offers other ways; a failed insert leaves none of the submitted values in the log |
| 10 invalid input | unit + integration | each field, unknown field, missing consent → 422, nothing stored; over-long campaign values are cut, not rejected |
| 11 sent twice | integration + component | same key same data → one row; same key other data → 409; two at once → one row; the browser makes a new key when the data changes |
| 12 campaign kept | unit + E2E | land with `utm_*`, browse, submit |
| 13 `generate_lead` once | component + E2E | success fires once, failure never; with dummy ids and Google requests intercepted, both tags load under the CSP and the event is sent |
| 14 language | E2E | switch keeps the page; `<html lang>`; both languages have the same shape (compiler) |
| 15 permission needed | unit | evidence without permission is not rendered |
| 16 phone layout | E2E | no sideways scroll at 360 px on every page; tap targets |
| 17 old anchors | E2E | `/#courses`, `/#signup`, `/#faq` |
| 18 private | integration + E2E | every team endpoint: no cookie, made-up token, expired, signed out, disabled member → 401; other origin, including the public site → 403; nothing cached; no Google requests from the team page |
| 19 work enquiries | integration + E2E | order, filters, paging without gaps or repeats; find by phone in different spellings, email, name; status change records who and when; a colleague's change in between → 409; unknown id → 404; CSV matches the filter, neutralises formulas and keeps Hindi names |
| 20 wrong passwords | integration | lock after five, unlock after 15 minutes and by command, same answer for every cause, nothing personal in the log |
| 21 session end | integration + E2E | 12 hours, sign-out, new password, back button shows no data |
| 22 own password | integration + E2E | link works once; used, expired and made-up links are refused with one message; too short a password; the link is not in the log |
| Accessibility | E2E | axe on every page in both languages and on the team page, keyboard-only finder, form and team page |
| Limits, trap, two hostnames | integration + Nginx container with the real web image | 429 with `Retry-After`, no queueing; trap returns 201 and stores nothing; each hostname refuses what belongs to the other, also through the web container |
| Deletion | integration | purge removes only enquiries past the period; a period below 90 days is refused; delete shows all matches first |
| Nightly job | script test | backup can be restored; a failing step stops the job before anything is deleted and sends no success report |

Tests never contact Google. Requests to Google's analytics hosts are intercepted.

## Risks & rollout
- **The database is the only copy of the enquiries** → a nightly job that stops at the first error: back up and check that the file can be read; copy it, encrypted, to another machine; delete backups older than 14 days; delete enquiries past the period; check free disk space; report success to the uptime monitor. The owner names the place for the copy. A test restore before the switch.
- **Nobody notices a new enquiry** → there is no alert in this release, so the team has to open the page at least daily to keep the 24-hour promise. Email alerts can follow once there is an account to send from.
- **Enquiries still reach the old place** → visitors with the old page open or cached keep sending to the Google script. After the switch the team checks the old place daily, until two weeks pass without a new entry.
- **Unapproved content goes live** → typed gates, plus the content checklist.
- **Old addresses:** today every address shows the home page. Before the switch, check the Nginx logs for addresses people really use and redirect them.
- **Rollout:** the owner creates a DNS name for the team page, used from the first trial on. The public pages run on a temporary hostname beside the old page. The trial has its own database, and the site goes live on a new, empty one, so nothing ever has to be emptied. Then the team accounts are created and the Nginx site is switched.
- **Rollback:** switch Nginx back to the static folder, which stays untouched and sends to the Google script as before. Keep the team page running, because it holds the enquiries received in between.

## ADRs needed
- 0001 stack (accepted by the framework), 0002 enquiries in our database, 0003 languages, 0004 static pages and CSP, 0005 team sign-in, and during the build 0006 one server with Docker Compose — all written and accepted.

## Architecture review (2026-12-30)
First review: approve with changes. Three findings concerned forwarding to Google and no longer apply (unnoticed failures, trial runs reaching the real script, duplicate rows). The others are included:

| Finding | Change |
|---|---|
| High: analytics would have shipped switched off | build arguments, loads only on the real site address, E2E test with intercepted requests |
| Medium: one shared rate limit behind the proxy | limits live in Nginx only |
| Medium: errors a visitor cannot fix | new key when data changes; long campaign values cut |
| Medium: form keeps old state | keyed by course, reset after success |
| Medium: contact details never deleted | nightly purge; browser sends the consent version |

Second review, of the team page and sign-in: approve with changes, all included.

| Finding | Change |
|---|---|
| High: backups could be lost with the server, and a failing job would go unnoticed | second encrypted copy elsewhere, job stops at the first error, monitor alerts on silence |
| High: the web container was a second route to the sign-in | `/api/*` rewrite only in development, allow-list per hostname, tested with the real images |
| Medium: the switch could lose enquiries | team checks the old place, separate trial database, minimum period |
| Medium: nobody could look up a person | search in the request body, same search for deletion |
| Medium: the operator would know every password | one-time link, members choose their own |
| Medium: failed inserts would log contact details | database errors reduced to class, code and constraint |
| Medium: members could overwrite each other's status | `expected_status`, 409 |
| Low: records of downloads and deletions would not last | logs go to the server's journal |

## Reviews of the finished site (2026-12-31)
Reviewed separately: API and scripts, database, website code, security, architecture, and whether the tests would notice when an acceptance criterion breaks. Every finding is fixed and has a test where a test can show it. Those that mattered most:

| Finding | Change |
|---|---|
| A half-filled form was lost when the visitor read the privacy page and came back, or changed the language | the form keeps its own address and what was typed, in memory only |
| Moving between pages could open the next page in the middle | no smooth scrolling between pages |
| Without scripts, or with a slow one, the form page showed grey boxes for ever | the placeholder shows phone, WhatsApp and email |
| A second status chosen while the first was being saved was dropped | the last choice is remembered and sent afterwards |
| A deletion on request found nothing when the pasted name held invisible characters, and did not mention related enquiries | the search ignores such characters, the command lists what else belongs to the same email or phone |
| A missing table was reported as "database did not answer", and `/ready` stayed green | bugs and outages are told apart, `/ready` asks the enquiries table for every column |
| The migration's way back would have deleted all enquiries | it refuses while there are any |
| Two nightly jobs could run at once | a lock |
| Many tests passed although the code was broken on purpose | those tests were rewritten or added |

### Second round (2026-12-31)
Security and website code were reviewed once more after these fixes, and the browser tests now also run in the engine of Safari, which every browser on an iPhone uses. No way was found for an outsider to reach enquiries.

| Finding | Change |
|---|---|
| One failed question "who is signed in?" replaced the whole team page with an error | only the first one does; later interruptions change nothing on the page |
| A new team member who chose a password in a colleague's browser went on under the colleague's name | choosing a password signs that browser out |
| Another open window went on showing enquiries after signing out | windows tell each other, and the page asks every minute |
| A command typed by hand with double quotes would have written a phone number into the log of the database | the role of the API writes no such messages |
| On an iPhone, "Send" with a missing name left the visitor at the end of the form, far away from the message | the first wrong field comes into view, in every browser |
| On an iPhone, the focus was lost whenever a pressed button disappeared | the page remembers what was pressed instead of asking the browser |
| An answer or the menu tapped on a slow phone before the scripts were ready had no effect | the answer counts later, and new browsers open the menu without scripts |
| A link tapped before the scripts were ready lost the campaign, for the enquiry and for Google Analytics, and the language switch also lost the chosen course | both are taken from the page before |
| An enquiry sent twice, because the language was changed while the first was on its way, was stored twice | the same details keep the same key for as long as the page is open |
| A status chosen during a refresh of the list cancelled the refresh, and new enquiries stayed invisible | the refresh is done again afterwards |
| A link to the page that is open did nothing, for example the logo at the end of the home page | it leads to the top |

### Third round (2026-12-31)
Both reviewers looked at the changes of the second round. Again no way was found for an outsider to reach enquiries.

| Finding | Change |
|---|---|
| Status changes waited for each other, so signing out overtook them: they were lost, or stored under the name of the next member | each change is sent at once, signing out waits for those on their way, and nothing is sent under another name |
| A second enquiry with the same details, for example for a second child, was confirmed but not stored | the key of an enquiry ends with its confirmation |
| A link to the page that is open still did nothing when something stood after `?`, as in every link from Instagram | only the path counts |
| Whoever signed in or chose a password in a colleague's browser left the colleague's session valid on the server for up to 12 hours | the same step ends it |
| "Show older enquiries" and a refresh of the list stopped each other | the wish waits for the refresh and survives a change of a status |
| A late answer to "who is signed in" brought the old name back, or signed out whoever had just signed in | an answer from before a sign-in or sign-out does not count |
| A CSV file that was still loading was saved for the next member at the same computer | only whoever asked for it gets it |
| Without a connection the enquiries stayed visible for ever | hidden after 15 minutes without an answer |
| A message about a failure stood above an empty form after the enquiry had been sent in the other language | the message belongs to what is in the form and goes with it |
| A reload brought back a course that the visitor had left | only a page opened through a link looks at the page before |
| A command that the administrator mistyped was written into the log of the database, and the check would not have noticed an unreadable log | the commands in the runbook switch such messages off; the check first makes sure that it can read the log |

Accepted, because they are rare and nothing gets lost that the visitor has typed:
- Two links tapped in a row, each before the scripts are ready, lose the campaign.
- When the answer to an enquiry arrives after a change of the language, only the first page confirms it. Sending it again from the second page does not store it twice.

### Fourth round (2026-12-31)
Both reviewers looked only at the changes of the third round. One finding was of medium weight, the others were small, and again an outsider had no way to reach enquiries.

| Finding | Change |
|---|---|
| "Try an activity" did nothing at every second tap, and the page that was opened next started in the middle | our own code follows every link to a place in the open page |
| After "Skip to content" the browser's Back button changed the address, but not the page | the same |
| Two changes of a status at the same time, or a filter chosen in between, could bring an old status back into the list | every change stops lists that are on their way; they are loaded again after the last one |
| Signing out hid that a change of a status had failed, and lost one that was chosen while it was still waiting | the list is locked, all changes are waited for, and the sign-in form says when one was not saved |
| The late answer to an enquiry emptied a form in which the visitor had begun the next one | it only counts for what was sent |
| A page that came back after a night in the background showed the enquiries until the API answered, up to 41 seconds | after 12 hours, as long as a session lasts, it hides them before it asks |
| When a colleague had signed in in another tab, the old list stayed until the answer came | the tab forgets it at once |
| A command that the administrator mistyped was repeated with the phone number, and the server's log keeps that | the message no longer contains what was typed |

Accepted, because they are rare and nothing gets lost that the visitor has typed:
- Someone who leaves the page while the enquiry is being sent and comes back through another link sees neither a confirmation nor a failure. Sending the same details again does not store them twice.
- Details that were sent without an answer, changed, sent, changed back and sent again may be stored twice.
- Someone who comes back with changed details while the first enquiry still waits for its answer has to wait for that answer, 20 seconds at most.
- Between 15 minutes and 12 hours in the background, the team page shows the list until the API answers, normally for less than a second. Hiding it each time would cost the member the place in the list and the search result.

### Fifth round (2026-12-31)
Both reviewers looked at the changes of the fourth round. They found nothing that broke and nothing that stands in the way of using them. What was small and quick to do is done:

| Finding | Change |
|---|---|
| Whoever clicked "Sign out" and closed the window while a change was still being saved stayed signed in for up to 12 hours | closing the window signs out at once |
| A CSV file that finished loading after the click on "Sign out" was still saved | not any more |
| A late refusal of what the member before had asked for threw out whoever had just signed in, on the screen only | it no longer counts for the next session |
| A phone number that the operator typed too early or pasted twice reached the server's log | the command runs without a terminal in the container (`-T`), tried with the production image |
| A correction that a visitor typed while the enquiry was being sent was lost | the fields wait for the answer |

Known and left for a later update, because no data is lost or stored wrongly:
- After "Try an activity" and a further page, Back leads to the activity in Chrome, not to the exact place that the visitor had left.
- A filter that is chosen in the second in which a status is being saved can show an old list until it is loaded again, for example when the member returns to the tab.
