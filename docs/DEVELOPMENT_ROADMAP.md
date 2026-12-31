# Development roadmap — InstaViv AI

> Living document. Claude reads this to understand priorities; keep statuses current.
> Detailed plans for each item go in `docs/plans/` (created with the `plan-feature` skill).

## Vision
A welcoming AI education website for children, young adults and non-technical adults. A visitor who knows nothing about AI finds the course that suits them, in their language and on their phone, tries a small activity, and sends an enquiry. The team follows it up from one private list.

## Milestones

### M0 — Foundation
- [x] Repository created from the framework, with Git and commit checks
- [x] Audit of the live site (`docs/requirements/website-redesign.md`)
- [x] `CLAUDE.md`, `docs/ARCHITECTURE.md` and ADR-0001 filled in
- [x] Plan approved: `docs/plans/2026-12-30-website-redesign.md`
- [x] Backend and frontend skeletons with health endpoints, error handling, structured logs and request ids
- [x] Database and first migration
- [x] Team sign-in (visitors have no accounts)
- [x] Docker compose for local development
- [x] CI green: all six jobs passed on GitHub on 2026-12-31

### M1 — MVP: find the right course and enquire
Plan for all items: `docs/plans/2026-12-30-website-redesign.md`

- [x] Design system and home page
- [x] Five course pages and the young-adults comparison
- [x] Course finder and one activity per course
- [x] How it works, AI Labs, FAQ, Privacy
- [x] Example of the AI learning assistant
- [x] Second language
- [x] Enrolment form and stored enquiries
- [x] Private team page: list, find a person, status, CSV download
- [x] Search, sharing, analytics, security headers

### M2 — Production launch
- [ ] Open items in `docs/CONTENT_TO_CONFIRM.md` answered or accepted as "ask us"
- [ ] Legal review of the consent wording and privacy notice
- [ ] `production-readiness` audit passes with no blockers
- [ ] DNS name for the team page (owner)
- [ ] Place for the second backup copy (owner)
- [ ] Trial run with its own database: public pages on a temporary hostname, team page on its final one
- [ ] Uptime monitor on the site, on `/api/ready` and on the nightly job; backup verified by a test restore
- [ ] Team told that new enquiries arrive on the team page. They also check the old place daily until two weeks pass without a new entry
- [ ] Nginx logs checked for old addresses that need a redirect
- [ ] Switch-over, with the old page kept as the rollback

### Later / ideas (not agreed)
- Real learning assistant on the site, once one exists and has been tested with learners
- Email alert for each new enquiry; notes and assignment on the team page
- Online payment, learner accounts and the learning platform itself
- More languages

## How this covers the phases in the brief
| Phase in the brief | Where |
|---|---|
| 1 Audit | M0, done |
| 2 Design system and home page | M1 |
| 3 Course pages | M1 |
| 4 Course finder | M1 |
| 5 Multilingual | M1 |
| 6 AI learning assistant | M1 as an example; a real one is listed under Later |
| 7 AI Labs, testimonials, FAQ | M1; real footage and testimonials need permissions |
| 8 Enrolment and lead management | M1: the form and the private team page |
| 9 SEO, analytics, performance, security | M1 |
| 10 Testing and production deployment | Testing in M1, deployment in M2 (owner starts it) |

## Out of scope (for now)
- Google Apps Script (owner's decision), learner accounts, payments, a live chatbot.

## Status log
| Date | Update |
|---|---|
| 2026-12-30 | Project created, live site audited, requirement and plan written, architecture review included in the plan |
| 2026-12-30 | Owner ruled out Google Apps Script. Plan revised: enquiries stay in our database, private team page added. Second architecture review included |
| 2026-12-30 | Plan approved by the owner. Build started with the design system and the home page |
| 2026-12-31 | All of M1 built. Architecture, security, database and code reviewed, findings fixed. Tried as a whole: the production images behind Nginx, backup and restore, and the installation from the runbook on an empty Ubuntu 24.04. What is left for M2 needs the owner |
| 2026-12-31 | Reviewed until the last fixes brought nothing serious any more, now also tested in the engine of Safari and iPhones. All tasks of the plan are done. The code is on GitHub, where all checks pass. Nothing is live yet |
