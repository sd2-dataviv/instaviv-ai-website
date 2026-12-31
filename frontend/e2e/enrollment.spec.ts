import { type Page } from "@playwright/test";
import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { localeNames } from "@/i18n/config";
import { fillIn, newVisitor } from "./support/enquiry";
import { waysToReachUs } from "./support/pages";
import {
  expect,
  expectAccessible,
  expectFocusInSight,
  expectReady,
  holdScripts,
  tabTo,
  test,
} from "./support/test";

const texts = en.enroll;
const course = "Course";
const campaign = "utm_source=instagram&utm_medium=social&utm_campaign=new-year";

/** What was reported to Google, as plain text. */
const reported = (page: Page) =>
  page.evaluate(() =>
    (window.dataLayer ?? []).map((entry) => {
      const command = Object.prototype.toString.call(entry) === "[object Arguments]";
      return JSON.stringify(command ? Array.from(entry as ArrayLike<unknown>) : entry);
    }),
  );

test("a visitor from Instagram enrolls and the team sees it", async ({ page, teamPage }) => {
  const visitor = newVisitor();
  await page.goto(`/?${campaign}`);
  const card = page.getByRole("link", { name: ": AI Beginner" });
  await expectReady(card);
  await card.click();
  await page.getByRole("link", { name: "Enroll in AI Beginner" }).first().click();

  await expect(page).toHaveURL("/enroll?course=ai-beginner");
  await expect(page.getByLabel(course, { exact: true })).toHaveValue("ai-beginner");
  // Fee, suitability and syllabus stand before the request for contact details.
  const details = page.getByRole("heading", { name: texts.form.title });
  const facts = [
    page.getByRole("term").filter({ hasText: "Fee" }),
    page.getByRole("term").filter({ hasText: "What you need to know before" }),
    page.getByRole("heading", { name: texts.topics }),
  ];
  for (const fact of facts) {
    const box = await fact.boundingBox();
    const form = await details.boundingBox();
    expect(box && form && (box.y < form.y || box.x < form.x), `${fact} comes first`).toBe(true);
  }

  await fillIn(page, texts, visitor);
  await page.getByRole("button", { name: texts.form.submit }).click();
  await expect(page.getByRole("heading", { name: texts.success.title })).toBeFocused();
  await expect(page.getByText("contact you within 24 hours about AI Beginner")).toBeVisible();
  await expectAccessible(page);

  await teamPage.goto("/team");
  const row = teamPage.getByRole("listitem").filter({ hasText: visitor.name });
  await expect(row).toContainText("AI Beginner");
  await expect(row).toContainText("Would like to learn in Hindi");
  await expect(row).toContainText("instagram · new-year");
  await expect(row.getByRole("combobox")).toHaveValue("new");
});

test("changing the language before the scripts are ready keeps course and campaign", async ({
  page,
}) => {
  const { form, success } = hi.enroll;
  const letScriptsThrough = await holdScripts(page);
  await page.goto(`/enroll?course=ai-for-kids&${campaign}`, { waitUntil: "commit" });
  await page.getByRole("link", { name: localeNames.hi }).click();
  // The browser follows the link itself, and what stood after `?` stays behind.
  await expect(page).toHaveURL("/hi/enroll");
  letScriptsThrough();

  await expect(page.getByLabel(form.labels.course, { exact: true })).toHaveValue("ai-for-kids");
  await fillIn(page, hi.enroll, newVisitor());
  const enquiry = page.waitForRequest("**/api/v1/enquiries");
  await page.getByRole("button", { name: form.submit }).click();
  expect((await enquiry).postDataJSON()).toMatchObject({
    course: "ai-for-kids",
    utm_source: "instagram",
    utm_medium: "social",
    utm_campaign: "new-year",
  });
  await expect(page.getByText(success.title)).toBeVisible();
  expect((await reported(page)).join()).toContain('"campaign_name":"new-year"');

  // The visitor goes on with an empty form. A reload does not bring the old choice back.
  const enroll = { name: hi.common.nav.enroll, exact: true };
  await page.getByRole("contentinfo").getByRole("link", enroll).click();
  await expect(page).toHaveURL("/hi/enroll");
  await expect(page.getByLabel(form.labels.course, { exact: true })).toHaveValue("");
  await page.reload();
  await expectReady(page.getByLabel(form.labels.course, { exact: true }));
  await expect(page).toHaveURL("/hi/enroll");
  await expect(page.getByLabel(form.labels.course, { exact: true })).toHaveValue("");
});

test("a failure loses nothing, and the statistics count one enquiry", async ({ page, watch }) => {
  const visitor = newVisitor();
  const keys: (string | undefined)[] = [];
  await page.route("**/api/v1/enquiries", async (route) => {
    keys.push(route.request().headers()["idempotency-key"]);
    if (keys.length > 1) return route.continue();
    return route.fulfill({ status: 503, json: { error: { code: "service_unavailable" } } });
  });
  const leads = async () =>
    (await reported(page)).filter((entry) => entry.includes("generate_lead"));

  await page.goto("/enroll?course=ai-for-adults");
  await fillIn(page, texts, visitor);
  await page.getByRole("button", { name: texts.form.submit }).click();
  const problem = page.getByRole("alert").filter({ hasText: texts.failure.unavailable });
  for (const way of waysToReachUs) {
    await expect(problem.locator(`a[href="${way}"]`)).toBeVisible();
  }
  await expect(page.getByLabel(texts.form.labels.name)).toHaveValue(visitor.name);
  await expect(page.getByLabel(texts.form.labels.email)).toHaveValue(visitor.email);
  await expectAccessible(page);
  expect(await leads()).toEqual([]);

  await page.getByRole("button", { name: texts.form.submit }).click();
  await expect(page.getByText(texts.success.title)).toBeVisible();
  // The same key again: had the first request arrived after all, there would still be one enquiry.
  expect(keys).toEqual([keys[0], keys[0]]);
  expect(await leads()).toEqual([
    '["event","generate_lead",{"course":"ai-for-adults"}]',
    '{"event":"generate_lead","course":"ai-for-adults"}',
  ]);

  const everything = (await reported(page)).join();
  for (const secret of [visitor.name, visitor.email, visitor.phone]) {
    expect(everything).not.toContain(secret);
  }
  expect(watch.outside.map((url) => url.href).sort()).toEqual([
    "https://www.googletagmanager.com/gtag/js?id=G-TEST000000",
    "https://www.googletagmanager.com/gtm.js?id=GTM-TEST000",
  ]);
});

test("a look at the privacy notice loses nothing", async ({ page }) => {
  const visitor = newVisitor();
  const { labels, privacyLink, submit } = texts.form;
  await page.goto("/enroll?course=ai-beginner");
  await page.getByLabel(course, { exact: true }).selectOption("ai-advanced");
  await fillIn(page, texts, visitor);
  await page.getByRole("link", { name: privacyLink }).click();
  await expect(page).toHaveURL("/privacy");
  await page.goBack();

  await expect(page.getByLabel(course, { exact: true })).toHaveValue("ai-advanced");
  await expect(page.getByLabel(labels.name)).toHaveValue(visitor.name);
  await expect(page.getByLabel(labels.email)).toHaveValue(visitor.email);
  await expect(page.getByLabel(labels.consent)).toBeChecked();

  // The connection is slower than the visitor.
  const connected = Promise.withResolvers<void>();
  await page.route("**/api/v1/enquiries", async (route) => {
    await connected.promise;
    await route.continue();
  });
  const answer = page.waitForResponse("**/api/v1/enquiries");
  await page.getByRole("button", { name: submit }).click();
  await page.getByRole("link", { name: privacyLink }).click();
  await expect(page).toHaveURL("/privacy");
  connected.resolve();
  expect((await answer).status()).toBe(201);
  await page.goBack();
  await expect(page.getByText(texts.success.title)).toBeVisible();
});

test("the next enquiry starts with a clean form", async ({ page }) => {
  const isClean = async () => {
    await expect(page.getByLabel(texts.form.labels.name)).toHaveValue("");
    await expect(page.getByLabel(texts.form.labels.phone)).toHaveValue("");
    await expect(page.getByLabel(texts.form.labels.consent)).not.toBeChecked();
    await expect(page.getByText(texts.success.title)).toBeHidden();
  };
  await page.goto("/enroll?course=ai-for-kids");
  await fillIn(page, texts, newVisitor());
  await page.getByRole("button", { name: texts.form.submit }).click();
  await expect(page.getByText(texts.success.title)).toBeVisible();

  // Straight on from the confirmation, with a link that names no course.
  const enroll = page.getByRole("contentinfo").getByRole("link", { name: "Enroll", exact: true });
  await enroll.click();
  await expect(page).toHaveURL("/enroll");
  await expect(page.getByLabel(course, { exact: true })).toHaveValue("");
  await isClean();

  // The same course again.
  await page.getByRole("banner").getByRole("link", { name: "InstaViv AI" }).click();
  await page.getByRole("link", { name: ": AI for Kids" }).click();
  await page.getByRole("link", { name: "Enroll in AI for Kids" }).first().click();
  await expect(page.getByLabel(course, { exact: true })).toHaveValue("ai-for-kids");
  await isClean();

  await enroll.click();
  await expect(page).toHaveURL("/enroll");
  await expect(page.getByLabel(course, { exact: true })).toHaveValue("");
  await isClean();
});

test("a second child with the same details gets an enquiry of its own", async ({
  page,
  teamPage,
}) => {
  const visitor = newVisitor();
  await page.goto("/enroll?course=ai-for-kids");
  for (const again of [false, true]) {
    if (again) {
      await page.getByRole("button", { name: texts.success.another }).click();
      await page.getByLabel(course, { exact: true }).selectOption("ai-for-kids");
    }
    await fillIn(page, texts, visitor);
    await page.getByRole("button", { name: texts.form.submit }).click();
    await expect(page.getByText(texts.success.title)).toBeVisible();
  }

  await teamPage.goto("/team");
  const rows = teamPage.getByRole("listitem").filter({ hasText: visitor.name });
  await expect(rows).toHaveCount(2);
});

test("a tap on the button leads to the first field that is missing", async ({ page }) => {
  await page.goto("/enroll?course=ai-advanced");
  await page.getByRole("button", { name: texts.form.submit }).click();

  const name = page.getByLabel(texts.form.labels.name);
  await expect(name).toBeFocused();
  await expect(name).toBeInViewport({ ratio: 1 });
  await expectFocusInSight(page);
});

test("works with the keyboard alone and says what is missing", async ({ page }) => {
  const visitor = newVisitor();
  const { labels, errors, submit } = texts.form;
  await page.goto("/enroll?course=ai-advanced");

  await tabTo(page.getByRole("button", { name: submit }));
  await page.keyboard.press("Enter");
  await expect(page.getByLabel(labels.name)).toBeFocused();
  for (const text of [errors.name, errors.phone, errors.email, errors.language, errors.consent]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await expectAccessible(page);

  await page.keyboard.type(visitor.name);
  await tabTo(page.getByLabel(labels.phone));
  await page.keyboard.type(visitor.phone);
  await tabTo(page.getByLabel(labels.email));
  await page.keyboard.type(visitor.email);
  await tabTo(page.getByRole("radio", { name: "English" }));
  await page.keyboard.press("Space");
  await tabTo(page.getByLabel(labels.consent));
  await page.keyboard.press("Space");
  await expect(page.getByText(texts.form.errorSummary)).toBeHidden();
  await tabTo(page.getByRole("button", { name: submit }));
  await page.keyboard.press("Enter");
  await expect(page.getByText(texts.success.title)).toBeVisible();
});

test("a link with an unknown course asks which one", async ({ page }) => {
  await page.goto("/enroll?course=ai-for-pets");

  await expect(page.getByLabel(course, { exact: true })).toHaveValue("not-sure");
  await expect(page.getByRole("link", { name: "Find my course" }).first()).toBeVisible();
});

test("when the form does not load, phone, WhatsApp and email stand there", async ({
  page,
  watch,
}) => {
  const stopped: string[] = [];
  await page.route("**/*.js", (route) => {
    stopped.push(route.request().url());
    return route.abort();
  });
  await page.goto("/enroll");

  const main = page.getByRole("main");
  await expect(main.getByText(texts.form.loading)).toBeInViewport({ ratio: 1 });
  for (const way of waysToReachUs) {
    await expect(main.locator(`a[href="${way}"]`)).toBeVisible();
  }
  await expectAccessible(page);
  expect(stopped.length).toBeGreaterThan(0);
  // Chrome complains about every script that did not arrive.
  watch.problems.length = 0;
});
