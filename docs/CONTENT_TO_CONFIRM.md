# Content to confirm before launch

For the owner of InstaViv AI. The proposal asks for these points to be confirmed before publication. Until then the site says plainly "Ask us" and shows phone, WhatsApp and email, so nothing here blocks a trial run. How to enter an answer: [frontend/README.md](../frontend/README.md).

## 1. Facts about the courses
File: `frontend/src/content/facts.ts`

| Fact | AI for Kids | AI Beginner | AI Intermediate | AI Advanced | AI for Adults |
|---|---|---|---|---|---|
| Price | ? | ? | ? | ? | ? |
| Age | ? | ? | ? | ? | 30+ (from the proposal) |
| Duration and weekly effort | ? | ? | ? | ? | ? |
| Languages the course is taught in | ? | ? | ? | ? | ? |
| Certificate | ? | ? | ? | ? | ? |
| Coding needed | ? | ? | ? | ? | no (from the proposal) |
| Self-paced, with AI learning assistant | not claimed | yes | yes | yes | not claimed |

## 2. Texts written for this site
Claude wrote them from the proposal. Please read them on the site and correct what does not match your courses.

- [ ] **Outlines** of the five courses (four topics each). They expand the "proposed learning focus" in section 2 of the proposal. The pages call them a planned outline until you approve them.
- [ ] **Who it is for, goals and questions** on each course page.
- [ ] **Learning method:** "story-based lessons with interactive activities" for children, self-paced lessons and projects for young adults, "practical, no-code learning with everyday tools" for adults.
- [ ] **AI Labs:** "InstaViv AI and Dataviv Technologies set up labs at universities, where students explore practical experiments", and the three points below it.
- [ ] **Learning assistant:** the site says that the three young-adult courses come with one, and shows a scripted conversation, labelled as an example. Is the assistant ready when the first learners start?
- [ ] **"We contact you within 24 hours"**, kept from the old site. Still true, also at weekends? Nobody is alerted when an enquiry arrives, so the team has to open the team page every day.
- [ ] **Hindi:** translated by Claude and not yet read by a native speaker. Please let someone read all pages on a phone.

## 3. Evidence that needs a permission
File: `frontend/src/content/evidence.ts`. Without a complete permission the site does not show an entry, and the section stays hidden.

- [ ] AI Labs: name of the institution, photos or video, written permission.
- [ ] Testimonials: quote, name, role, written permission. For anyone under 18, a parent's permission.
- [ ] A recording of the real learning assistant, to replace the example.
- [ ] Hero photo: cropped from the concept picture in the proposal, which shows people made by AI. Replace it with an approved photo.
- [ ] The original vector file of the InstaViv logo. The mark was redrawn from `instaviv_logo.png`.

## 4. For a lawyer
- [ ] Consent text of the form in both languages, and the privacy page. Both describe what the software does; neither was checked legally.
- [ ] Enquiries are deleted after 12 months, backups after 14 more days.
- [ ] Google Analytics and Tag Manager start without asking the visitor first, as on the old site. The privacy page says so. Is a consent banner needed?
- [ ] Name and contact of the person responsible for data requests.

## 5. For the launch
- [ ] Address of the team page, for example `team.datavivtech.in`.
- [ ] Who may sign in (name and email of each person), and who looks after the server.
- [ ] The place for the second copy of the nightly backup: another server or a storage account you control. Best is one that can lock files against deletion ("object lock"), so that nobody who breaks into the web server can destroy the copies too.
- [ ] Google Tag Manager, yes or no? Your container `GTM-582VSFJG` is empty today. Whoever may publish in it could also read what visitors type into the form. Recommendation: leave it out until marketing needs a tag, and protect the Google accounts with two-step sign-in. Google Analytics works without it.
- [ ] An uptime monitor that can also wait for the nightly report.
- [ ] What happens to the enquiries collected through the Google script. They stay there and are not imported.

## Left out on purpose
- "12+ courses", "24/7 support", "100% hands-on", "Verified certificate", "Career support", "Live cohort": the proposal replaces or withholds these.
- The "Alumni Review" with photo and five stars: no name and no permission on file.
- The robot picture: it contains "100+ expert mentor" and "5,000+ successful student", and the proposal asks for no generic robots.
