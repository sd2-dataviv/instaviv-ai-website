import { type Page } from "@playwright/test";
import { en } from "@/content/en";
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

test("a page opens at its top, and Back at the old place, without a journey", async ({ page }) => {
  const position = () => page.evaluate(() => Math.round(scrollY));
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

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the help beside the missing form fades in", async ({ page }) => {
    await page.goto("/enroll");
    const help = page.getByRole("main").getByText(en.enroll.form.loading);
    await expect(help.locator("..")).toHaveCSS("opacity", "1");
  });
});
