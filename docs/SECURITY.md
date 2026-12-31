# Security design & threat model — InstaViv AI

Standards: `.claude/rules/security.md`. Review agent: `security-reviewer`. Revisit this document when adding roles, learner accounts, integrations, file handling, payments, or a public page that shows visitor input.

## Assets
| Asset | Sensitivity | Where |
|---|---|---|
| Enquiries (name, email, phone, course, status) | high: personal data | table `enquiries` (the only copy), its backups on two machines, CSV files the team downloads |
| Team passwords | critical | `team_members.password_hash` (Argon2id) |
| Team sessions | critical | cookie in the browser; hash in `team_sessions` |
| One-time password links | critical for 24 hours | the operator's screen and the message to the member; hash in `team_members` |
| Database password | critical | environment on the server only |
| Course content and brand | low | repository |

There are no visitor accounts, payments or uploads.

## Actors & roles
| Role | Can |
|---|---|
| Visitor | view public pages, send an enquiry |
| Team member | sign in on the team hostname and work enquiries |
| Operator | run commands on the server over SSH |

### Permission matrix
| Action | Visitor | Team member | Operator |
|---|---|---|---|
| Read public pages | yes | yes | yes |
| Create an enquiry | yes (rate limited) | yes | yes |
| List, find and download enquiries, change a status | no | yes, all of them | through the database |
| Delete enquiries | no | no | yes (`delete-enquiries`) |
| Choose a password | no | their own, through a one-time link | no |
| Add, disable, enable or unlock an account, create a password link | no | no | yes (commands) |

## Trust boundaries
Browser ↔ Nginx (TLS) · public hostname ↔ team hostname (separate origins in the browser, but the same site for cookies) · Nginx ↔ web and api (this server only) · web ↔ api and database (separate networks, no way across) · api ↔ PostgreSQL (a role that owns this one database and nothing else) · browser → Google Analytics and Tag Manager (public pages only). The API makes no outgoing requests.

## Authentication design (ADR-0005)
- Random 256-bit token in a `__Host-` cookie: `HttpOnly`, `Secure`, `SameSite=Strict`. Only its hash is stored. Valid for 12 hours, not extended.
- Sign-out ends one session at once; `disable-member` or a new password ends all of the member's sessions. A lock does not end open sessions. Signing in or choosing a password also ends the session that the browser had before, whoever it belongs to.
- Requests that change something, sign in or search must carry the team address as `Origin`.
- Passwords: at least 12 characters, and not what somebody would try first, such as `Instaviv@2026`, the member's name or `1234…`. A command prints a link that works once and for 24 hours; the member chooses the password there, so nobody else knows it. The token stands after `#`, so it reaches no server log. No sign-up, no default account, no reset by email.
- Five wrong passwords lock the account for 15 minutes, and Nginx limits sign-ins per connection. Unknown address, wrong password, disabled and locked accounts get the same answer in about the same time. Two password checks run at a time, because Argon2id uses much memory.

## Authorization design
- Enforced in the service layer: every read or change of an enquiry requires the signed-in member as an argument.
- One role. Enquiries belong to the team, not to one member, so there is no per-owner check.
- `/docs` and `/openapi.json` are off in production.

## Threats & controls (STRIDE-style)
| Threat | Example | Control |
|---|---|---|
| Spoofing | guessing a team password | Argon2id, lock, limit in Nginx, no first guesses such as `Instaviv@2026`, one answer for every cause |
| Spoofing | working under a colleague's name | each member chooses their own password; the operator never learns it |
| Spoofing | enquiry in someone else's name | accepted: the team confirms by phone. Rate limit slows mass abuse |
| Tampering | another site, or a script on our public one, changes a status with the member's cookie | `Origin` must be the team address, JSON only, CORS off. `SameSite=Strict` stops foreign sites only, because both hostnames count as the same site |
| Tampering | extra fields such as `status` in a public enquiry | schemas reject unknown fields |
| Tampering | a name like `=HYPERLINK(...)` that runs when the CSV is opened | cells that start with `= + - @`, tab or line break get a leading `'`, and all cells are in quotes |
| Repudiation | "I never agreed to be contacted" | consent time and the version of the wording are stored with each enquiry |
| Repudiation | on a shared computer, a change is recorded under the colleague who signed in before | choosing a password signs that browser out; tabs tell each other when somebody signs in or out; the page asks who is signed in every minute and whenever a member returns to it; signing out locks the list, waits for changes that are on their way and says when one was not saved, and closing the window meanwhile signs out as well; as soon as the page knows of another member, it sends nothing more for the one before |
| Repudiation | who changed a status or downloaded the list | status changes record member and time; downloads are logged with member and count; the logs are in the server's journal and survive a deploy |
| Information disclosure | code injected through Tag Manager on a public page reads enquiries | the team page has its own hostname, so the browser keeps its answers from such code; Nginx has an allow-list for each hostname; the production web image has no route to the API |
| Information disclosure | whoever may publish in Tag Manager reads what visitors type into the form | not prevented: the policy of the public pages trusts Google. The container is empty today. Recommended to the owner: build without its id until a tag is needed, and two-step sign-in for the Google accounts (`docs/CONTENT_TO_CONFIRM.md`) |
| Information disclosure | contact details in logs or URLs | logs carry ids only; database errors are logged as class, SQLSTATE and constraint; PostgreSQL logs neither rows nor statements, and no errors of commands that the API or, with the runbook, the operator sends; validation errors omit submitted values, and so do the commands on the server, which run without a terminal that would repeat what is typed; team URLs carry filters only, the text to find someone travels in the body |
| Information disclosure | the next person at a team computer reads the enquiries of the member before | signing in or out makes the page and its other tabs forget all enquiries at once; a session that ended otherwise is noticed within a minute, or when somebody returns to the page; answers are `no-store`; without an answer to who is signed in, the page hides the enquiries after 15 minutes. When the last answer is older than a session can be (12 hours), it hides them before it asks |
| Information disclosure | the next person at a shared computer reads what somebody typed but did not send | it is only in the memory of the open page. Reloading or closing deletes it, and so does the confirmation that it was sent |
| Information disclosure | child's personal data | the form asks for the parent or guardian only and says not to enter the child's details |
| Denial of service | flood of enquiries or huge bodies | limit per connection and body size in Nginx (the only place that sees the real address; the team hostname takes no enquiries at all), field length limits, statement timeouts. The API listens on localhost only |
| Denial of service | one program uses up the memory of the server | a memory limit for each container |
| Denial of service | keeping a member's account locked on purpose | accepted for a small team: the limit in Nginx does not prevent it, but members who are signed in are not affected; `unlock-member` |
| Denial of service | the server is lost together with the only copy of the enquiries | nightly backup with an encrypted copy on another machine, alarm when the job does not report success, tested restore |
| Denial of service | somebody who has taken over the server deletes the copies as well | a second place that locks files against deletion, recommended in the runbook; the owner chooses it |
| Elevation of privilege | script hidden in a name | shown as text; strict nonce CSP on the team page; no third-party code there |
| Elevation of privilege | a flaw in the website or the API leads further | programs run without root rights and cannot change their own files; the website reaches neither API nor database; the API's database role cannot run programs or read files |

The test for each control is listed in the test plan of the feature that introduced it (`docs/plans/`).

## Security headers & web config
CSP (two policies, ADR-0004), HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `frame-ancestors 'none'`. CORS stays off: each hostname only talks to its own origin.

## Data protection
- Collected: name, email, phone, course, language, campaign and page. Nothing else, and never a child's details.
- Encrypted in transit (TLS). Both backup copies are encrypted, the second one before it leaves the server. The database itself is as safe as the disk of the server.
- Deleted 12 months after arrival (`ENQUIRY_RETENTION_DAYS`, at least 90); backups are kept for 14 days on both machines. Downloaded CSV files are the team's responsibility.
- A visitor's request to see, correct or delete their data: the team finds the enquiry, the operator corrects it in the database or runs `delete-enquiries`. Runbook step.
- After a restore: end all sessions, repeat the deletions made since the backup (the journal has their ids), check that disabled accounts are still disabled, and reset the passwords that were changed since, because the old ones work again. Runbook step.
- Open: legal review of the retention period, the consent wording and the privacy notice (`docs/CONTENT_TO_CONFIRM.md`).

## Dependency & secret management
Lockfiles committed; CI runs pip-audit, npm audit and gitleaks. Rotate secrets immediately on suspected exposure. The address of the old Google Apps Script has been public in the old page's source; turn the script off once the old page is retired for good, not earlier, because the old page is the rollback.

## Incident response
See `docs/RUNBOOK.md`, section 9, "Suspected break-in or leak". Contact: to be named by the owner before launch.
