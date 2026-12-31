# Requirement: InstaViv AI website redesign

- **Status:** Built, waiting for the owner's answers in `docs/CONTENT_TO_CONFIRM.md` and for the launch (milestone M2)
- **Owner:** Product owner, InstaViv AI
- **Priority / target:** P0, milestone M1
- **Source:** `InstaViv_AI_Website_Redesign_Proposal.docx` (primary specification) and the audit of the live site below

## Problem
https://enroll.datavivtech.in presents 12 technical courses to engineers: live cohorts, code terminals, "accuracy 98.7%". The people InstaViv now wants to reach are children (through their parents), young adults and non-technical adults over 30, most of them arriving from Instagram on a phone. They cannot tell which course is for them, and the page asks for contact details before giving a syllabus, price or suitability.

### What the live site is today (audited 2026-12-30)
| Finding | Evidence | Consequence for the rebuild |
|---|---|---|
| One static HTML file, byte-identical to `ai-starts-here.zip` | matching SHA-256 | We have the full source. There is no backend, database or build |
| The page is blank until React loads from unpkg.com | `support.js:1143-1147` | Slow on phones, and search engines receive an empty page |
| No `<title>`, description, sitemap or favicon | `robots.txt`, `sitemap.xml` and every unknown path return the home page with 200 | SEO starts from zero |
| Enquiries are posted from the browser to a Google Apps Script. If the script fails, the enquiry is lost | `ai-starts-here.html:2474` | Not carried over (owner's decision, 2026-12-30). The new site stores enquiries itself |
| GA4 `G-3T1P0YW4RW` and a `generate_lead` event | `ai-starts-here.html:21-27` | **Must keep working** |
| GTM container `GTM-582VSFJG` is published with no tags in it | public container file | Keep it loaded so marketing can use it later |
| Links used in campaigns may point at `/#courses`, `/#signup`, `/#faq` | section ids | Keep those anchors working |
| Unattributed 5-star "Alumni Review" beside a real person's photo; "12+ courses", "24/7 support", "verified certificate" | page copy | Do not carry over without confirmation |

## Goal & success metrics
- Goal: a visitor who knows nothing about AI finds the right one of five courses and sends a course-specific enquiry, on a phone, in a few taps.
- Metric: enquiry completion rate (`generate_lead` / visitors), split by course and campaign source.
- Metric: share of course-finder starts (`course_finder_start`) that reach a recommendation (`course_finder_complete`).
- Metric: enquiries confirmed to a visitor but missing for the team: zero.

## Users & permissions
| Role | Can | Cannot |
|---|---|---|
| Visitor (no account) | Read every page, use the finder and activities, send an enquiry | Read any stored enquiry |
| Team member (signed in) | Choose their own password; see all enquiries, filter them, find a person, change a status, download the list | Delete enquiries, manage accounts |
| Operator | Add, disable, enable and unlock team accounts, create one-time password links, delete a person's enquiries on request, read logs, all on the server | Learn a team member's password |

## User stories
- As a parent coming from Instagram, I want to know in one screen that there is a course for my child, so that I don't leave.
- As a college student, I want to see which level fits me, so that I don't pick one that is too easy or too hard.
- As a homemaker or business owner, I want to know I can learn AI without coding, so that I feel it is meant for me.
- As a visitor more comfortable in another language, I want to switch the site's language, so that I understand what I am signing up for.
- As a team member, I want one private list where each enquiry names the course and the campaign, so that we follow up properly.
- As a team member, I want to mark who has been contacted, so that nobody is forgotten or called twice.

## Acceptance criteria
1. **Given** a visitor opens the home page, **then** they see "AI for everyone", "Learn at your pace, in your language", *Explore courses* and *Find my course*, with no code terminal, training statistic or technical jargon in the hero.
2. **Given** the course section, **then** five courses appear in three groups: Children (AI for Kids), Young adults (Beginner, Intermediate, Advanced) and Adults.
3. **Given** the course finder, **when** the visitor answers, **then** the result follows this table exactly:

   | Who is learning? | How familiar with AI? | Recommendation |
   |---|---|---|
   | My child | not asked | AI for Kids |
   | An adult or working professional | not asked | AI for Adults |
   | A young adult or college student | Completely new to AI | AI Beginner |
   | A young adult or college student | I understand the basics | AI Intermediate |
   | A young adult or college student | Ready for advanced concepts | AI Advanced |

4. **Given** a course page, **then** it shows who it is for, prerequisites, what the learner will achieve, syllabus, an example activity, languages, learning method, expected effort, price, course FAQs and an enrol action, all above or before any request for contact details.
5. **Given** a fact that has not been confirmed (price, age range, duration, certificate), **then** the page says so plainly and offers a way to ask. It never shows an invented value.
6. **Given** the "self-paced" and "AI learning assistant" messages, **then** they are attributed to the young-adult courses only.
7. **Given** a visitor chooses *Enrol* on a course, **then** the form opens with that course selected and the stored enquiry names it.
8. **Given** a valid enquiry, **then** it is saved, the visitor sees a confirmation, and it appears on the team page with its course, language, campaign and time.
9. **Given** the enquiry cannot be saved, **then** the visitor is told that it was not sent, keeps everything typed and is offered phone, email and WhatsApp. A confirmation is only shown for a saved enquiry.
10. **Given** invalid input, **then** each field explains what to fix and nothing is saved.
11. **Given** the same submission is sent twice (double tap, retry), **then** one enquiry is stored.
12. **Given** a visitor lands with campaign parameters and browses other pages first, **then** the enquiry still carries those parameters.
13. **Given** a successful enquiry, **then** `generate_lead` fires exactly once. It does not fire on failure.
14. **Given** the language switch, **then** the same page opens in the other language and `<html lang>` matches.
15. **Given** a testimonial or lab photo without a recorded permission, **then** it cannot be published.
16. **Given** a 360 px wide phone, **then** nothing scrolls sideways, tap targets are at least 44 px, and the enrol action stays reachable.
17. **Given** an old link to `/#courses`, `/#signup` or `/#faq`, **then** it still lands on the matching section.
18. **Given** someone who is not signed in, **then** no enquiry can be read or changed: the team page shows only the sign-in form, and the API refuses.
19. **Given** a signed-in team member, **then** they see enquiries newest first, can filter by course and status, set a status (new, contacted, enrolled, closed), find a person by phone, email or name, and download the filtered list as a CSV file. If a colleague changed the status in the meantime, they are told instead of overwriting it.
20. **Given** five wrong passwords, **then** the account is locked for 15 minutes, and no answer reveals whether an account exists.
21. **Given** a sign-out, a new password, or 12 hours since sign-in, **then** the team member must sign in again.
22. **Given** a new team member, **then** they choose their own password through a link that works once and expires after 24 hours. Nobody else learns the password.

## Edge cases & error states
- Offline, timeout or server error on submit: keep everything typed, explain, and offer phone, email and WhatsApp.
- Bots filling the hidden field get a normal-looking response and nothing is stored (current behaviour).
- Enquiry about a child: ask for the parent's or guardian's details only, never the child's.
- Unknown course in a link: fall back to "Not sure yet", never an error page.

## Non-functional requirements
- Performance: readable without JavaScript; LCP under 2.5 s on a mid-range phone over 4G.
- Security & privacy: enquiries contain personal data. Only signed-in team members can read them, logs never contain them, and consent is explicit and recorded.
- Accessibility: WCAG 2.1 AA.
- SEO: title, description, canonical and language alternates on every page; sitemap; share image.
- Brand: palette and type from the proposal, section 1.

## Out of scope
- Learner accounts, the learning platform itself, and online payment.
- Google Apps Script. Enquiries already collected through it are not imported.
- Alerts for new enquiries, notes, assigning an enquiry to a person, a web page for managing team accounts.
- A live AI chatbot on the website, unless the owner decides otherwise (open question).
- Deployment to the production server.

## Open questions
Tracked with owners in [`docs/CONTENT_TO_CONFIRM.md`](../CONTENT_TO_CONFIRM.md). None of them block the build. The site is designed to be honest about each gap.
- [ ] Price, age range, effort, prerequisites and syllabus for each course
- [ ] Which languages each course is actually taught in
- [ ] Whether certificates are offered
- [ ] Whether a real learning assistant exists that could be shown or integrated
- [ ] Approved lab footage, institution names and testimonials, with permissions
- [ ] Legal review of the consent wording and privacy notice, and how long enquiries are kept
- [ ] Whether the team wants an email for each new enquiry, and from which account
