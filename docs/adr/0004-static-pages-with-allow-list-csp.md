# 0004. Keep public pages static with an allow-list Content Security Policy; use nonces on the team page

- **Status:** Accepted (approved by the owner with the plan, 2026-12-30)
- **Date:** 2026-12-30
- **Deciders:** Product owner

## Context
Next.js writes small inline scripts into every page. A strict policy needs a fresh nonce per request, which forces every page to be rendered per request. Visitors mostly arrive on phones from Instagram, so first load matters. The public pages show no user-generated content, hold no session and use no cookies of our own. The team page (ADR-0002) is the opposite: a few visits a day, a session, and text typed by strangers.

## Options considered
1. **Nonce per request**
   - Pros: blocks injected inline scripts.
   - Cons: no static pages, slower first load, more server work. Google Tag Manager would still be able to add scripts.
2. **Static pages, `script-src 'self' 'unsafe-inline'` plus Google's tag host**
   - Pros: fully static. Still blocks scripts from other hosts, framing, plugins, base-tag hijacking and posting forms or data elsewhere.
   - Cons: an injected inline script would run.

## Decision
**Public pages:** option 2, set in `next.config.ts`. The main risk that nonces address is injected markup, and these pages never show visitor input. Their root layout exports `ensureStatic = "navigation"`, so the build fails if any page starts to depend on request data.

Of Google's addresses, the policy names only those that Tag Manager and Analytics need. [Google's own guide](https://developers.google.com/tag-platform/security/guides/csp) suggests `*.google.com`. We left that out, because anybody can have a form or a script there.

**Team page:** option 1. `proxy.ts` runs for this page only, sets a strict policy with a fresh nonce and allows no other host. The page loads no analytics.

Checked with a prototype on Next.js 16.5.3: a public page that reads a request header stops the build; the team page is the only one rendered per request, works under the strict policy, and an injected inline script is blocked.

## Consequences
- Positive: public pages can be cached anywhere and load fast; the page with personal data has the strongest policy.
- Negative: the public policy is weaker against inline injection. That is one reason why the team page has its own hostname (ADR-0005). Revisit this ADR before showing visitor input on a public page.
- Negative: two policies to maintain.
- Negative: `ensureStatic` needs `cacheComponents`, and with it Next.js keeps up to three visited pages alive in the browser, hidden. Each of them has to deal with that:
  - What should start afresh has to reset itself, such as the form after sending.
  - An open menu has to close when its page is left. A hidden one would block the whole site.
  - A hidden page is told the address of the page that is shown. The form therefore reads the course only from its own address.
- Adding a marketing tag (for example a Meta pixel) needs its host added to the policy. This is deliberate: it makes new trackers a reviewed change.
