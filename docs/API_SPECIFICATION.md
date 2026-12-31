# API specification — InstaViv AI

The exact contract is `backend/openapi.json`, written from the code by `cd backend && uv run python -m app.openapi`. A test fails when the file is out of date. The website generates its types from it (`cd frontend && npm run gen:api`). Outside production the API also serves `/docs` and `/openapi.json`. This document explains what the schema cannot say. Conventions: `.claude/rules/api-design.md`. Reasons: ADR-0002, ADR-0005.

## Who reaches what
| Address | Allowed by Nginx |
|---|---|
| Public hostname | `POST /api/v1/enquiries`, and `/api/ready` (leads to `/ready`) |
| Team hostname (`TEAM_URL`) | `/api/v1/`, except sending an enquiry, because no limit applies there |

Breaking changes get a new version path. New endpoints and new optional fields may be added within v1.

## Conventions
- JSON in `snake_case`, UUIDs as strings, times in UTC (`2026-12-30T15:47:54.421293Z`).
- Unknown fields in a body are refused. A body needs `Content-Type: application/json`.
- Every answer of the API carries `X-Request-ID` and `Cache-Control: no-store`. An `X-Request-ID` from Nginx is kept if it has 8 to 64 letters, digits or hyphens. Nginx itself answers what it refuses (403, 404, 413, 429). Of these, only 429 has the format below.
- CORS is off. The browser always talks to its own hostname.

## Signing in
- `POST /api/v1/sessions` sets the cookie `__Host-team_session` (`HttpOnly`, `Secure`, `SameSite=Strict`, 12 hours). Everything marked "member" needs it and answers `401 unauthenticated` without a valid one.
- Everything marked "origin" must also carry `Origin: <TEAM_URL>`, exactly. Browsers send it by themselves with these methods. A missing or different one gets `403 origin_not_allowed`. In development this means: open the team page on the address in `TEAM_URL`, because `localhost` and `127.0.0.1` are different origins.
- Five wrong passwords lock the account for 15 minutes. Unknown address, wrong password, disabled and locked account all get the same `401 sign_in_failed`.
- Accounts are created on the server: `python -m app.cli add-member <email> "<name>"` prints `<TEAM_URL>/team/password#<token>`. The page reads the token after `#` and sends it to `POST /api/v1/passwords`. The link works once and for 24 hours.

## Errors
```json
{ "error": { "code": "not_found", "message": "This enquiry does not exist.", "details": {} }, "request_id": "8f1c…" }
```
`message` is English and meant for developers. Pages show their own text, chosen by `code`.

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `bad_request` | the body cannot be read at all |
| 400 | `invalid_link` | password link unknown, used, replaced or expired |
| 401 | `unauthenticated` | no valid session: show the sign-in form |
| 401 | `sign_in_failed` | signing in did not work, for whatever reason |
| 403 | `origin_not_allowed` | not sent by the team page |
| 404 | `not_found` | no such enquiry or address |
| 405 | `method_not_allowed` | |
| 409 | `idempotency_key_reused` | the key belongs to an enquiry with other data |
| 409 | `status_changed` | someone else changed the status first, see below |
| 422 | `validation_error` | `details` is a list of `{field, code}`. It never repeats what was sent. The codes are those of Pydantic, plus `easy_to_guess` for a password |
| 429 | `rate_limited` | sent by Nginx, with `Retry-After` in seconds |
| 503 | `service_unavailable` | the database cannot be reached or did not answer in time: try again, an enquiry with the same key |
| 500 | `internal_error` | a bug, or a database that does not fit this version. Trying again does not help. Look for the `request_id` in the log |

## Endpoints
| Method and path | Who | Request | Success | Errors besides 422 and 503 |
|---|---|---|---|---|
| `POST /api/v1/enquiries` | anyone | `EnquiryCreate`, header `Idempotency-Key` | 201 `EnquiryReceipt` | 409, 429 |
| `GET /api/v1/enquiries` | member | `status`, `course`, `limit` (1–100, default 50), `cursor` | 200 `EnquiryList` | 401 |
| `POST /api/v1/enquiries/search` | member, origin | `{text}` | 200 `EnquirySearchResult`, the 50 newest | 401, 403 |
| `PATCH /api/v1/enquiries/{id}` | member, origin | `{status, expected_status}` | 200 `EnquiryRead` | 401, 403, 404, 409 |
| `GET /api/v1/enquiries/export` | member | `status`, `course` | 200 CSV file | 401 |
| `POST /api/v1/sessions` | origin | `{email, password}` | 200 `TeamMemberRead`, sets the cookie, ends the session that this browser had before | 401, 403, 429 |
| `GET /api/v1/sessions/current` | member | | 200 `TeamMemberRead` | 401 |
| `DELETE /api/v1/sessions/current` | member, origin | | 204, removes the cookie | 401, 403 |
| `POST /api/v1/passwords` | origin | `{token, password}`, 12 to 200 characters, not easy to guess | 204, ends all sessions of the member and the one that this browser had before, whoever it belongs to | 400, 403, 429 |
| `GET` or `HEAD` `/health`, `/ready` | internal | | 200 | `/ready`: 503 without database, 500 when a migration was forgotten |

### Sending an enquiry
```http
POST /api/v1/enquiries
Content-Type: application/json
Idempotency-Key: 6f0c6a1e-6f0f-4f43-8f0e-2f9f8f1f0001

{
  "name": "Meera Joshi", "email": "meera@example.com", "phone": "+91 90000 12345",
  "course": "ai-for-kids", "preferred_language": "hi",
  "consent": true, "consent_version": "2026-12-30",
  "page": "/enroll?course=ai-for-kids", "utm_source": "instagram"
}
```
| Field | Rule |
|---|---|
| `name` | 2 to 80 characters. Starts with a letter of any script, then letters, spaces, `.`, `'`, `’`, `-` and `॰` (the sign for short forms in Hindi) |
| `email` | up to 120 characters, stored in lower case |
| `phone` | 10 to 15 digits, not all the same. Spaces, hyphens, dashes, brackets and a leading `+` are fine; only digits and the `+` are stored |
| `course` | one of the five course slugs or `not-sure` |
| `preferred_language` | `en`, `hi` or `other` |
| `consent`, `consent_version` | `true`, and which wording was shown: up to 40 letters, digits, `.`, `_`, `-` |
| `page` | required, cut at 2048 characters |
| `utm_source`, `_medium`, `_campaign`, `_term`, `_content` | optional, cut at 200 characters |
| `website` | hidden trap. A person never sees it; if it is filled, the answer looks normal and nothing is stored |

- Invisible characters, which often come along when text is pasted, are removed and repeated spaces become one before the rules apply. A check in the browser should do the same, or it refuses what the API accepts.
- **Idempotency key:** a new random UUID for each enquiry. Send the same key again when the answer got lost: name, email, phone, course and language must be the same, and the original receipt comes back. Anything else with the same key gets 409, so make a new key when the visitor changes something.
- There is no `Location` header, because an enquiry has no address that a visitor may open.

### Working with enquiries
- The list is newest first. Pass `next_cursor` back unchanged for the next page; `null` means there is none. `new_count` counts all enquiries with status `new`, whatever the filter.
- Search looks for part of a name, part of an email, or a phone number. Ten digits or more are compared by the last ten, so `+91`, `0` and spaces do not matter in Indian numbers. For others, leave out the country code and the `0`. `'` and `’` count as the same, and the invisible joiners of Hindi do not count. The text travels in the body, so that no log contains it.
- `expected_status` is the status the member saw. If someone else changed it in the meantime, nothing is changed and `details` says what happened:
  ```json
  { "error": { "code": "status_changed", "message": "…",
    "details": { "status": "enrolled", "status_changed_by": "Ravi Nair", "status_changed_at": "2026-12-30T15:41:46.928004Z" } },
    "request_id": "…" }
  ```
  Repeating one's own change, for example after a lost answer, is not a conflict.
- The CSV file has the fields of `EnquiryRead`, UTF-8 with byte order mark, Indian time, and phone numbers in groups without `+`. All cells are in quotes. Cells that a spreadsheet would run as a formula start with `'`.

## Rate limits
Set in Nginx only, because it sees the visitor's address: enquiries 3 per minute with a burst of 30; sign-in and password links 5 per minute with a burst of 5. Counted per IPv4 address, or per first half of an IPv6 address, because the second half belongs to one connection.

## Change log
| Date | Version | Change | Breaking? |
|---|---|---|---|
| 2026-12-30 | v1 | First version | — |
