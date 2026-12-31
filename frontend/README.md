# Website: what to change where

All texts and facts are in `src/content`. Pages and layout take them from there, so a change in one place shows everywhere. English is in `src/content/en`, Hindi in `src/content/hi`, always with the same files and the same entries.

| I want to change                             | File in `src`                                   | Also needed                                                         |
| -------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------- |
| Price, age, duration, languages, certificate | `content/facts.ts`                              | see the example below                                               |
| Texts of a course                            | `content/*/courses/`                            | both languages                                                      |
| Any other text                               | the file named after the page in `content/*/`   | both languages; keep `{names}` in curly brackets as they are        |
| Lab photo, testimonial                       | `content/evidence.ts`                           | picture in `assets/`; without a complete permission it is not shown |
| Phone, email, WhatsApp, social media         | `content/site.ts`                               |                                                                     |
| Consent text of the form                     | `content/*/enroll.ts`                           | a new `consentVersion` in `lib/enquiry.ts`; a test reminds you      |
| Privacy text                                 | `content/*/privacy.ts`                          | `privacyUpdated` in `content/site.ts`                               |
| Top of the home page                         | `content/*/home.ts`, `assets/hero-learners.jpg` | new pictures for shared links, see below                            |
| Colors, type, spacing                        | `app/globals.css`                               |                                                                     |

**Publish a fact.** Add it to the course in `src/content/facts.ts`. All pages in both languages show it.

```ts
"ai-for-kids": {
  ...open,
  price: confirmed(4999), // rupees
  age: confirmed({ from: 8, to: 14 }),
  effort: confirmed({ weeks: 6, hoursPerWeek: 3 }),
  languages: confirmed(["en", "hi"]),
  certificate: confirmed(true),
  outlineApproved: true, // removes the note "this is a planned outline"
},
```

Then enter the same in the list at the top of `src/content/claims.test.ts`. The test compares both, so nothing is published by accident.

**Pictures for shared links** (WhatsApp, Facebook). While `npm run dev` runs: `node scripts/share-images.mjs http://127.0.0.1:3000 en hi`

**Add a language.** Add it in `src/i18n/config.ts`, copy `src/content/en` to a new folder and translate it, and make its picture for shared links. `npm run typecheck` lists everything that is still missing. A language with letters of its own also needs a font in `src/app/fonts.ts` (used in `src/app/globals.css`).

Do not publish anything that nobody has confirmed: an open fact says "Ask us", and that is fine.

Before you publish: `npm test -- --run && npm run lint && npm run typecheck`. Changes reach visitors with the next version (`docs/RUNBOOK.md`, section 5).

## How the code is arranged

| Folder             | Holds                                                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/[locale]` | public pages, built once for each language                                                                                                   |
| `src/app/team`     | private team page, English only, nothing from Google                                                                                         |
| `src/components`   | parts of pages, one folder per feature                                                                                                       |
| `src/lib`          | logic without layout: course finder, activities, form rules, API client, analytics                                                           |
| `src/i18n`         | languages and addresses                                                                                                                      |
| `e2e`              | browser tests against the production images, in Chrome and in the engine of Safari (first `bash deploy/test/stack.sh up` in the root folder) |

The rules for code are in `.claude/rules/frontend.md`, the reasons in `docs/adr`.
