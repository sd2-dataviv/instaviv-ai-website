import AxeBuilder from "@axe-core/playwright";
import {
  test as base,
  type BrowserContext,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import { memberState, teamUrl } from "./stack";

export { expect } from "@playwright/test";

interface Watch {
  /** Errors in the browser console. Blocked by the content policy, for example. */
  readonly problems: string[];
  /** Requests to other companies. They are answered here and never leave this computer. */
  readonly outside: URL[];
}

async function watchContext(context: BrowserContext): Promise<Watch> {
  const watch: Watch = { problems: [], outside: [] };
  const pages = new Set<string>();
  context.on("request", (request) => {
    if (request.isNavigationRequest()) pages.add(request.url());
  });
  context.on("weberror", (error) => watch.problems.push(error.error().message));
  context.on("console", (message) => {
    // The browser reports every refusal of the API and every page that does not exist. The tests
    // look at what the visitor sees then.
    const { url } = message.location();
    const refused = message.text().startsWith("Failed to load resource");
    const expected = refused && (url.includes("/api/v1/") || pages.has(url));
    if (message.type() === "error" && !expected) watch.problems.push(`${message.text()} ${url}`);
  });
  await context.route(
    (url) => !url.hostname.endsWith(".test"),
    async (route) => {
      watch.outside.push(new URL(route.request().url()));
      await route.fulfill({ contentType: "text/javascript", body: "" });
    },
  );
  return watch;
}

export const test = base.extend<{ watch: Watch; teamPage: Page }>({
  watch: [
    async ({ context }, provide) => {
      const watch = await watchContext(context);
      await provide(watch);
      expect(watch.problems, "errors in the browser console").toEqual([]);
    },
    { auto: true },
  ],
  /** The team page in a browser of its own, signed in as the test member. */
  teamPage: async ({ browser }, provide) => {
    const context = await browser.newContext({ baseURL: teamUrl, storageState: memberState });
    const watch = await watchContext(context);
    await provide(await context.newPage());
    // Before closing: Playwright takes a picture then, and the page refuses the style it uses.
    const problems = [...watch.problems];
    await context.close();
    expect(problems, "errors in the browser console").toEqual([]);
    expect(watch.outside, "requests to other companies").toEqual([]);
  },
});

/** Automatic checks against WCAG 2.1, levels A and AA. */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const found = violations.map(({ id, nodes }) => ({ id, where: nodes.map(({ html }) => html) }));
  expect(found, "accessibility problems").toEqual([]);
}

export async function expectNoSidewaysScroll(page: Page) {
  // Not `innerWidth`: a phone zooms out to show content that is too wide.
  const width = page.viewportSize()?.width;
  const content = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(content, "width of the page").toBeLessThanOrEqual(width ?? 0);
}

/** Everything to tap is at least 44 px wide and high, apart from links inside a sentence. */
export async function expectTapTargets(page: Page) {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll("a[href], button, select, summary, input")]
      // For a checkbox inside its label, the whole label can be tapped.
      .map((element) => element.closest("label") ?? element)
      .filter(
        (element) => element.checkVisibility() && getComputedStyle(element).display !== "inline",
      )
      .filter((element) => {
        const onlyForScreenReaders = element.closest(".sr-only") !== null;
        const { width, height } = element.getBoundingClientRect();
        return !onlyForScreenReaders && Math.round(Math.min(width, height)) < 44;
      })
      .map((element) => element.outerHTML.slice(0, 200)),
  );
  expect(small, "too small to tap").toEqual([]);
}

/** Holds all scripts back, as on a slow connection. Returns what lets them through. */
export async function holdScripts(page: Page): Promise<() => void> {
  const arrive = Promise.withResolvers<void>();
  await page.route("**/*.js", async (route) => {
    await arrive.promise;
    await route.continue();
  });
  return arrive.resolve;
}

/**
 * Waits until the element reacts to a tap. A quiet network says nothing about that: on a busy
 * computer the scripts have arrived seconds before they run. React marks what it has taken over.
 */
export async function expectReady(target: Locator) {
  const taken = () =>
    target.evaluate((element) =>
      Object.keys(element).some((key) => key.startsWith("__reactProps")),
    );
  await expect.poll(taken, { message: "taken over by the scripts" }).toBe(true);
}

/** Neither the header nor the bar at the bottom of course pages hides what has the focus. */
export async function expectFocusInSight(page: Page) {
  const covered = () =>
    page.evaluate(() => {
      const element = document.activeElement;
      if (!element || element === document.body) return "nothing has the focus";
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const free = [top + 1, bottom - 1].every((y) => {
        const front = document.elementFromPoint((left + right) / 2, y);
        return front && (element.contains(front) || front.contains(element));
      });
      return free ? null : element.outerHTML.slice(0, 200);
    });
  // Safari scrolls a moment after it has moved the focus.
  await expect.poll(covered, { message: "covered", intervals: [20, 50, 100] }).toBeNull();
}

/** Presses Tab until the element has the focus, as a visitor without a mouse does. */
export async function tabTo(target: Locator) {
  const page = target.page();
  for (let presses = 0; presses < 60; presses += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Not reachable with the Tab key: ${target.toString()}`);
}
