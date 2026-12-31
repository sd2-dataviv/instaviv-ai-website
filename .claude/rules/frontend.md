---
paths:
  - "frontend/**/*.{ts,tsx,js,jsx,css}"
  - "frontend/package.json"
  - "frontend/next.config.*"
---

# Frontend standards (Next.js + React + TypeScript)

## Structure
```
frontend/src/
  app/                 routes (App Router): page.tsx, layout.tsx, loading.tsx, error.tsx, not-found.tsx
  components/ui/       reusable presentational components (no data fetching)
  components/<feature>/ feature components
  lib/api/             typed API client + endpoint functions (the only place that calls the backend)
  lib/validation/      zod schemas
  lib/                 utilities, hooks (hooks/ if many)
  types/               shared types (prefer generating from the backend OpenAPI spec)
```
- Colocate feature-specific components, hooks and tests with the route or feature that owns them.

## TypeScript
- `strict: true` plus `noUncheckedIndexedAccess`. No `any`; use `unknown` and narrow. No non-null assertions (`!`) without a comment.
- Type API responses. Prefer generating types from the backend's OpenAPI schema (`openapi-typescript`) over hand-writing them.
- Validate data crossing a trust boundary (API responses you don't control, URL params, form input) with zod.

## Server vs client components
- Default to **Server Components**. Add `"use client"` only for interactivity, browser APIs or client state — and push it to the smallest leaf component.
- Fetch data on the server where possible. Never expose secrets to the client: only `NEXT_PUBLIC_*` variables reach the browser, and nothing secret may use that prefix.
- Use Server Actions or route handlers for mutations; validate their input with zod on the server as well.

## Data fetching & state
- All backend calls go through `lib/api/`. It sets the base URL, credentials, timeouts, and maps the backend error envelope to a typed error.
- Be explicit about caching (`cache`, `revalidate`, `revalidatePath/Tag`). Authenticated, per-user data must not be cached across users.
- Client-side server state: TanStack Query (or SWR) — don't hand-roll fetch-in-useEffect. Local UI state: `useState`/`useReducer`; add a global store only with a real need.

## Forms
- `react-hook-form` + `zodResolver`, sharing the zod schema with the submit handler. Show field-level errors and server errors. Disable submit while pending; prevent double submission.

## UI quality
- Every route that loads data has `loading.tsx` and `error.tsx` (or Suspense/error boundaries). Handle empty states explicitly.
- Accessibility (WCAG 2.1 AA): semantic HTML, labels for every input, keyboard navigable, visible focus, alt text, sufficient colour contrast, `aria-*` only when semantics are insufficient.
- Responsive by default (mobile first). Use `next/image` for images and `next/font` for fonts.
- Never render untrusted HTML. `dangerouslySetInnerHTML` requires sanitization (DOMPurify) and a comment explaining why.

## Code quality
- Components are small and focused; extract when a file grows past ~200 lines or does two things.
- No business logic duplicated from the backend — the backend is the source of truth for rules and permissions. Frontend checks are UX only.
- ESLint (`next/core-web-vitals`, typescript-eslint) and Prettier must pass. `npm run typecheck` must pass.
- Avoid adding heavy dependencies; check bundle impact.
