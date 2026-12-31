import { en } from "@/content/en";
import { courseFacts } from "@/content/facts";
import { coursePath, enrollPath } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";
import { expect, expectFocusInSight, expectReady, test } from "./support/test";

const { common, coursePage } = en;

for (const slug of courseSlugs) {
  test(`${slug} answers what visitors want to know first`, async ({ page, isMobile }) => {
    const course = en.courses[slug];
    await page.goto(coursePath(slug));
    const main = page.getByRole("main");

    await expect(main.getByRole("heading", { level: 1 })).toHaveText(course.name);
    for (const title of [
      coursePage.forWhom,
      coursePage.goals,
      coursePage.outline,
      coursePage.activity,
      coursePage.faq,
    ]) {
      await expect(main.getByRole("heading", { level: 2, name: title })).toBeVisible();
    }
    for (const label of [coursePage.prerequisites, coursePage.method]) {
      await expect(main.getByRole("term").filter({ hasText: label })).toBeVisible();
    }
    // Confirmed with a value or named as open, but never left out.
    const { price, effort, languages, age, certificate } = common.facts.labels;
    for (const label of [price, effort, languages, age, certificate]) {
      await expect(main.getByText(label, { exact: true }).first()).toBeVisible();
    }
    if (!courseFacts[slug].outlineApproved) {
      await expect(main.getByText(coursePage.outlineNote)).toBeVisible();
    }
    // Contact details are asked for on the enrollment page only.
    await expect(main.getByRole("textbox")).toHaveCount(0);

    const enroll = main.getByRole("link", {
      name: coursePage.enrollIn.replace("{course}", course.name),
    });
    await expect(enroll.first()).toBeVisible();
    for (const link of await enroll.all()) {
      await expect(link).toHaveAttribute("href", enrollPath("en", slug));
    }
    if (isMobile) {
      // The way to enroll stays in reach while the visitor reads.
      await main.getByRole("heading", { name: coursePage.outline }).scrollIntoViewIfNeeded();
      await expect(enroll.last()).toBeInViewport({ ratio: 1 });
    }
  });
}

test("the example activity can be reached and played", async ({ page }) => {
  const text = en.activities.patterns;
  await page.goto(coursePath("ai-for-kids"));
  await page.getByRole("link", { name: coursePage.tryActivity }).click();

  await expect(page.getByRole("heading", { name: text.title })).toBeInViewport();
  const moon = page.getByRole("button", { name: text.shapes.moon });
  await expectReady(moon);
  // The Tab key goes on from there, and not from the button at the top of the page.
  await page.keyboard.press("Tab");
  await expect(page.locator("#activity :focus")).toHaveCount(1);
  await moon.click();
  await expect(page.getByText(text.right)).toBeVisible();
  // The button that had the focus is gone. The next one gets it, so that nobody who uses the keyboard
  // has to start again at the top of the page.
  const next = page.getByRole("button", { name: text.next });
  await expect(next).toBeFocused();
  await expect(next).toBeInViewport();
});

test("the keyboard never leads behind the header or the bar at the bottom", async ({
  page,
  browserName,
}) => {
  await page.goto(coursePath("ai-beginner"));
  const reached = new Set<string>();
  // Down the page and up again.
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let presses = 0; presses < 50; presses += 1) {
      await page.keyboard.press(key);
      const element = await page.evaluate(() => document.activeElement?.outerHTML ?? "");
      // After the last one the focus leaves the page for the browser itself.
      if (element.startsWith("<body")) continue;
      reached.add(element);
      await expectFocusInSight(page);
    }
  }
  // In Safari the Tab key stops at buttons and questions, but not at links.
  expect(reached.size).toBeGreaterThan(browserName === "webkit" ? 5 : 30);
});
