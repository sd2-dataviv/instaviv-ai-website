# 0005. Team sign-in with server-side sessions, on its own hostname

- **Status:** Accepted (approved by the owner with the plan, 2026-12-30)
- **Date:** 2026-12-30
- **Deciders:** Product owner

## Context
The team page (ADR-0002) shows names, emails and phone numbers, so it needs sign-in. A handful of people will use it. The public pages load Google Tag Manager, and whoever can edit that container can run code on them. Browsers separate sites by hostname, not by path.

## Options considered
**How a person stays signed in**
1. **Random token in an `HttpOnly` cookie, session stored in PostgreSQL**
   - Pros: can be ended at once; nothing for a script to steal; no signing key to protect.
   - Cons: one small query per request.
2. **JWT**
   - Pros: no lookup.
   - Cons: cannot be ended early without a lookup; refresh and key handling for no benefit at this size.
3. **Password in Nginx (basic auth)**
   - Pros: almost nothing to build.
   - Cons: no sign-out or lock; the API could not tell who changed a status, and would trust the proxy for authorization.
4. **Sign in with Google**
   - Pros: no passwords here.
   - Cons: another Google dependency, just after the owner chose to drop one.

**Where the page lives**
- **Same hostname, `/team`:** a script on a public page could read enquiries whenever a team member is signed in. `HttpOnly` and `SameSite` do not prevent that.
- **Its own hostname:** a script on the public site can neither read the answers of the team API nor open the team page and look inside. It could still send requests, because browsers treat two subdomains of `datavivtech.in` as the same site and `SameSite=Strict` lets the cookie through. The `Origin` check refuses them.

## Decision
Option 1, on its own hostname. The page is part of the same Next.js app and the same API. Nginx has an allow-list for each hostname. Public: the public pages, `POST /api/v1/enquiries` and `/api/ready`. Team: `/team`, `/_next/` and `/api/v1/`, so no public page and no marketing tag ever runs on that address. Sending an enquiry is refused there, because the limit applies on the public hostname only. The production web image has no route to the API of its own and runs in a separate network; the `/api/*` rewrite exists in development only.

- Token: 256 random bits in a `__Host-` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`), stored as a hash, valid 12 hours.
- Requests that change something, sign in or search must carry the team address as `Origin`. CORS stays off.
- Passwords: Argon2id, at least 12 characters, and none of the first guesses (our names, the member's name, rows such as 1234). The operator creates the account and hands over a link that works once and for 24 hours; the member chooses the password there. The token stands after `#`, so it reaches no server log, and only its hash is stored. No sign-up, no default account, no reset by email.
- Five wrong passwords lock the account for 15 minutes. Every failure gives the same answer. Open sessions survive a lock; a new password or `disable-member` ends them.
- One role. Everyone on the team sees all enquiries. Deleting is a command on the server.

## Consequences
- Positive: a compromised marketing tag cannot reach enquiries; access can be withdrawn immediately.
- Negative: the owner needs a second DNS name and certificate.
- Negative: someone who knows a member's email can keep that account locked, and the limit in Nginx does not stop it, because five tries per 15 minutes are enough. Accepted for a small team: members who are signed in are not affected, and `unlock-member` helps.
- Follow-up: more than one role, or accounts for learners, need a new ADR.
