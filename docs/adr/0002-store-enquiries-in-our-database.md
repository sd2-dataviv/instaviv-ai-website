# 0002. Keep enquiries in our own database and give the team a private page

- **Status:** Accepted (approved by the owner with the plan, 2026-12-30)
- **Date:** 2026-12-30
- **Deciders:** Product owner

## Context
Today the browser posts each enquiry straight to a Google Apps Script. If the script is down, over quota or slow, the enquiry is lost and the visitor sees an error. Its address is public in the page source, so anyone can send to it. On 2026-12-30 the owner decided that the new site does not use Google Apps Script. The brief asks for "enrolment and lead management", so the team needs a way to see and follow up enquiries.

## Options considered
1. **Keep the Google Apps Script, directly or behind our server**
   - Ruled out by the owner.
2. **Store in PostgreSQL, team works them on a private page of the site**
   - Pros: the visitor sees the confirmation only once the enquiry is stored; course, campaign, consent and follow-up status in one place; no outside service.
   - Cons: we now need sign-in, and the database is the only copy.
3. **Store in PostgreSQL and send each enquiry by email**
   - Pros: no sign-in to build; the team is alerted.
   - Cons: needs a mail account and retries; no status, so nobody sees who has been called; personal data spreads over inboxes.

## Decision
Option 2. An enquiry is the whole business value of this site, and following it up is a shared task, so the team needs one list with a status rather than copies in inboxes.

The page shows enquiries (newest first, by course and status), finds a person by phone, email or name, changes a status, and downloads the list as CSV. Finding a person is included because otherwise the team would download the whole list for every call back, and copies would collect on phones and laptops. Anything more waits until the team asks for it.

## Consequences
- Positive: no outside service between the visitor and the team; no retry logic; the API makes no outgoing requests at all.
- Negative: sign-in and personal data over HTTP need care (ADR-0005, `docs/SECURITY.md`).
- Negative: the database is the only copy. Before launch we need a nightly backup, an encrypted second copy on another machine (the owner names the place), an alarm when the job does not report success, and a tested restore.
- Negative: nobody is alerted. The team must open the page daily. Email alerts can be added later as a separate step that never blocks storing.
- Negative: production needs Docker on the server instead of a static folder.
