# 0003. Serve each language as static pages with typed content files

- **Status:** Accepted (approved by the owner with the plan, 2026-12-30)
- **Date:** 2026-12-30
- **Deciders:** Product owner

## Context
"In your language" is half of the site's promise. Pages must be fast on phones, findable in search in each language, and impossible to ship half-translated. Copy changes a few times a year and is edited by developers for now.

## Options considered
1. **Locale path segment, typed content modules, no library**
   - Pros: every page is prerendered; a missing translation is a compile error; no dependency.
   - Cons: plural and date formatting are ours to handle (`Intl` covers what we need).
2. **`next-intl`**
   - Pros: message formatting, ecosystem.
   - Cons: a runtime dependency for features this site does not use.
3. **A headless CMS**
   - Pros: non-developers can edit.
   - Cons: another service, another login, and unconfirmed facts become easy to publish by accident.

## Decision
Option 1. English is the default and has no prefix (`/courses`), so existing campaign links keep working. Other languages use a prefix (`/hi/courses`). In `next.config.ts`, one rewrite in `afterFiles` sends every path without a known language to the `en` segment, and `/en/...` redirects to the short form, so each page has one address. The visitor chooses the language. We do not redirect by browser setting, because that breaks shared links and surprises people.

Because the site is small and mostly static, compile-time safety is worth more than editing tools.

Each course has its own folder (`courses/ai-beginner/page.tsx`) that calls one shared component, instead of a `[slug]` segment. With `[slug]`, an unknown course returns status 404 but an empty document until JavaScript runs. With fixed folders, `global-not-found.tsx` returns a complete page.

Checked with a prototype on Next.js 16.5.3 (2026-12-30): all pages prerendered, `/en/...` redirects keep campaign parameters, unknown addresses return a complete 404 page, and links navigate without a page reload in both languages.

## Consequences
- Positive: adding a language starts with one line in `src/i18n/config.ts` and one folder in `src/content`, and the compiler lists what is missing. It cannot see the rest: a font for the script (`fonts.ts`, `globals.css`), a preview picture for sharing, and room in the header, which shows all languages side by side.
- Negative: `global-not-found` is still marked experimental in Next.js. If it is withdrawn, unknown addresses fall back to the framework's plain 404 page. The page does not know the visitor's language, so it shows both.
- Negative: `optimisticRouting` is switched off in `next.config.ts`. With it, the router guesses the structure of a page from addresses it has seen. Because English has no prefix, it took `/find-my-course` for the home page in a language of that name, and requests in advance answered 404. The browser tests fail on every such request, so they show whether a later Next.js can do without the switch.
- Negative: copy changes need a deploy. Revisit if non-developers must edit weekly.
- Follow-up: translations need review by a fluent speaker before launch.
