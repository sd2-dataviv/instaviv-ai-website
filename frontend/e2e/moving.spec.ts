import { type Page } from "@playwright/test";
import { en } from "@/content/en";
import { coursePath, paths } from "@/i18n/paths";
import { expect, expectReady, test } from "./support/test";

// The other tests ask for less motion, which makes them faster and steadier. Most visitors do not.
test.use({ contextOptions: { reducedMotion: "no-preference" } });

/** Notes from now on where each frame stood. Returns the different places on the given page. */
async function watchScrolling(page: Page) {
  const frames = await page.evaluateHandle(() => {
    const seen: { path: string; top: number }[] = [];
    const note = () => {
      seen.push({ path: location.pathname, top: Math.round(scrollY) });
      requestAnimationFrame(note);
    };
    note();
    return seen;
  });
  return async (path: string) =>
    new Set((await frames.jsonValue()).filter((frame) => frame.path === path).map((f) => f.top));
}

const positionOn = (page: Page) => () => page.evaluate(() => Math.round(scrollY));

test("a page opens at its top, and Back at the old place, without a journey", async ({ page }) => {
  const position = positionOn(page);
  await page.goto("/");
  const card = page.getByRole("link", { name: ": AI Advanced" });
  await card.scrollIntoViewIfNeeded();
  const before = await position();
  expect(before).toBeGreaterThan(300);

  const there = await watchScrolling(page);
  await card.click();
  await expect(page.getByRole("heading", { level: 1, name: "AI Advanced" })).toBeVisible();
  await expect.poll(position).toBe(0);
  // One jump at most. A page that scrolls to its place shows many more.
  expect((await there("/courses/ai-advanced")).size).toBeLessThanOrEqual(2);

  const back = await watchScrolling(page);
  await page.goBack();
  await expect(card).toBeVisible();
  await expect.poll(async () => Math.abs((await position()) - before)).toBeLessThan(2);
  expect((await back("/")).size).toBeLessThanOrEqual(2);
});

// Instagram adds something to every link that leads out of it.
for (const address of ["/", "/?fbclid=abc123"]) {
  test(`a link to the page that is open leads to its top, at ${address}`, async ({ page }) => {
    await page.goto(address);
    const logo = page.getByRole("banner").getByRole("link", { name: "InstaViv AI" });
    await expectReady(logo);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    await logo.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });
}

test("a button leads to its place in the page every time", async ({ page }) => {
  const { tryActivity, activity } = en.coursePage;
  await page.goto(`${coursePath("ai-beginner")}#activity`);
  const button = page.getByRole("link", { name: tryActivity });
  const place = page.getByRole("heading", { name: activity });
  await expectReady(button);
  // The first time it stands in the address already.
  for (const next of ["ai-intermediate", "ai-advanced"] as const) {
    for (let taps = 0; taps < 2; taps += 1) {
      await page.evaluate(() => scrollTo(0, 0));
      await expect(place).not.toBeInViewport();
      await button.click();
      await expect(place).toBeInViewport();
    }
    // The next page opens at its top all the same. The one before stays in the browser, but hidden.
    const course = en.courses[next].name;
    await page.getByRole("contentinfo").getByRole("link", { name: course }).click();
    await expect(page.getByRole("heading", { level: 1, name: course })).toBeVisible();
    await expect.poll(positionOn(page)).toBe(0);
  }
  await button.click();
  await expect(place).toBeInViewport();
  await page.goBack();
  // Safari may be one pixel off.
  await expect.poll(positionOn(page)).toBeLessThan(2);
  await expect(page).toHaveURL(coursePath("ai-advanced"));

  // Also on a page that was kept. The other two are hidden now, each with a place of that name.
  await page.goBack();
  const kept = en.courses["ai-intermediate"].name;
  await expect(page.getByRole("heading", { level: 1, name: kept })).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(place).not.toBeInViewport();
  await button.click();
  await expect(place).toBeInViewport();
});

test("Back works after a visitor has skipped the menu with the keyboard", async ({ page }) => {
  await page.goto(paths.faq);
  const skip = page.getByRole("link", { name: en.common.skipToContent });
  await expectReady(skip);
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const course = en.courses["ai-beginner"].name;
  await page.getByRole("contentinfo").getByRole("link", { name: course }).click();
  await expect(page.getByRole("heading", { level: 1, name: course })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: en.faq.heading.title })).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the help beside the missing form fades in", async ({ page }) => {
    await page.goto("/enroll");
    const help = page.getByRole("main").getByText(en.enroll.form.loading);
    await expect(help.locator("..")).toHaveCSS("opacity", "1");
  });
});
