# Security standards (always apply)

Security is part of every change, not a separate phase. When a change touches authentication, authorization, user input, file handling, outbound requests, or data exposure, run the `security-reviewer` agent before finishing.

## Secrets
- Never commit secrets, API keys, tokens, private keys, or real credentials — not in code, tests, fixtures, docs, or examples. Use environment variables; list names (not values) in `.env.example`.
- Never read, print, or log `.env` contents. Rotate any secret that was ever committed (removing it from git is not enough).

## Authentication
- Passwords hashed with Argon2id (or bcrypt) via a vetted library — never plain, never fast hashes (MD5/SHA*).
- Prefer secure, `HttpOnly`, `Secure`, `SameSite=Lax/Strict` cookies for browser sessions. If using JWTs: short-lived access tokens, rotating refresh tokens, validate `alg`, `exp`, `iss`, `aud`; never accept `alg: none`; never store tokens in `localStorage`.
- Rate-limit and lock out brute force on login, password reset, and OTP endpoints. Use constant-time comparison for secrets.
- Password reset / email verification tokens are single-use, random (≥128 bits), hashed at rest, and expire.

## Authorization (OWASP A01 — the most common real-world bug)
- Deny by default. Every endpoint declares who may call it.
- Check **object-level** access in the service layer for every read/update/delete: does this user own / belong to the tenant of this resource? Never trust IDs from the client.
- Scope repository queries by user/tenant so cross-tenant access requires deliberate effort.
- Role checks happen on the server. Hiding a button in the UI is not authorization.
- Tests must include "user A cannot access user B's resource" cases.

## Input handling (Injection, XSS)
- Validate all input with Pydantic/zod: types, lengths, formats, enums. Reject unknown fields.
- SQL only via ORM/bound parameters. No string-built SQL, shell commands (`subprocess` with `shell=True`), `eval`, `pickle` on untrusted data, or `yaml.load` (use `safe_load`).
- React escapes output by default; never bypass it with unsanitized `dangerouslySetInnerHTML`.
- File uploads: allow-list types (check content, not just extension), size limits, random server-side names, store outside the web root or in object storage, never execute.

## Outbound requests (SSRF)
- Never fetch arbitrary user-supplied URLs from the server. If required, allow-list hosts/schemes, block private/link-local/metadata IP ranges, disable redirects or re-validate them, and set timeouts.

## Web protections
- CORS: explicit allow-list of origins from settings; never `*` with credentials.
- CSRF protection for cookie-authenticated state-changing requests (SameSite + CSRF token or origin check).
- Security headers (via Next.js config/Nginx): `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors`/`X-Frame-Options`.
- HTTPS everywhere in production; redirect HTTP → HTTPS.

## Data protection & logging
- Collect the minimum personal data. Encrypt sensitive data at rest where required; TLS in transit.
- Never log passwords, tokens, secrets, full card numbers, or unnecessary PII. Redact in error reports.
- Error responses are generic; details go to server logs with the `request_id`.
- Log security-relevant events (logins, failed logins, permission denials, admin actions) for auditing.

## Dependencies & supply chain
- Add dependencies only when needed; prefer well-maintained, widely used packages. Pin via lockfiles (`uv.lock`, `package-lock.json`).
- CI runs `pip-audit`, `npm audit`, and gitleaks; don't merge with known high/critical vulnerabilities without a documented exception.
- Docker images: slim/official base images, non-root user, no secrets in layers or build args.

## OWASP Top 10 quick map
A01 Access control → object-level checks · A02 Crypto failures → Argon2, TLS, no homemade crypto · A03 Injection → ORM + validation · A04 Insecure design → threat model in `docs/SECURITY.md` · A05 Misconfiguration → headers, CORS, debug off in prod · A06 Vulnerable components → audits · A07 Auth failures → rate limits, session hygiene · A08 Integrity → lockfiles, signed CI · A09 Logging failures → audit logs, no secrets in logs · A10 SSRF → URL allow-lists.
