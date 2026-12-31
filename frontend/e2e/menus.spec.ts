import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { coursePath, paths } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";
import {
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  expectReady,
  expectTapTargets,
  holdScripts,
  test,
} from "./support/test";

const { nav } = en.common;

test.describe("menu on a phone", () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, "Wide screens show the links at once."));

  test("leads to every course and page", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: nav.openMenu });
    const menu = page.getByRole("dialog", { name: nav.menu, exact: true });
    await expectReady(button);
    await button.click();
    for (const path of [
      ...courseSlugs.map(coursePath),
      ...[paths.courses, paths.finder, paths.howItWorks, paths.aiLabs, paths.faq, paths.enroll],
    ]) {
      await expect(menu.locator(`a[href="${path}"]`)).toBeVisible();
    }
    await expectNoSidewaysScroll(page);
    await expectTapTargets(page);
    await expectAccessible(page);

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();

    await button.click();
    await menu.getByRole("link", { name: nav.faq }).click();
    await expect(page).toHaveURL(paths.faq);
    await expect(menu).toBeHidden();
  });

  test("opens before the scripts are ready, and closes afterwards", async ({ page }) => {
    const letScriptsThrough = await holdScripts(page);
    await page.goto("/", { waitUntil: "commit" });
    await page.getByRole("button", { name: nav.openMenu }).click();
    const menu = page.getByRole("dialog", { name: nav.menu, exact: true });
    await expect(menu).toBeVisible();

    letScriptsThrough();
    const link = menu.getByRole("link", { name: nav.faq });
    await expectReady(link);
    await expect(menu).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(paths.faq);
    await expect(menu).toBeHidden();
  });

  test("closes when the visitor goes back", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: ": AI Beginner" }).click();
    await expect(page).toHaveURL(coursePath("ai-beginner"));
    await page.getByRole("button", { name: nav.openMenu }).click();
    await page.goBack();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("link", { name: ": AI Beginner" })).toBeInViewport();
  });

  // The page of the other language is kept in the browser, with everything that belongs to it. A
  // menu that stayed open there would block this page as well.
  test("does not stay open in the other language", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "हिंदी" }).click();
    await expect(page).toHaveURL("/hi");
    await page.getByRole("button", { name: hi.common.nav.openMenu }).click();
    await expect(page.getByRole("dialog", { name: hi.common.nav.menu })).toBeVisible();
    await page.goBack();

    await expect(page).toHaveURL("/");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await page.getByRole("button", { name: nav.openMenu }).click();
    await expect(page.getByRole("dialog", { name: nav.menu, exact: true })).toBeVisible();
  });

  test("can still be closed after a tablet was turned", async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto("/");
    await page.getByRole("button", { name: nav.openMenu }).click();
    await page.setViewportSize({ width: 1180, height: 820 });

    await page.getByRole("button", { name: nav.closeMenu }).click();
    await page.getByRole("navigation").getByRole("link", { name: nav.faq }).first().click();
    await expect(page).toHaveURL(paths.faq);
  });
});

test.describe("courses menu on a wide screen", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "Phones have another menu."));

  test("leads to every course", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("banner").getByRole("button", { name: nav.courses });
    const links = page.getByRole("banner").getByRole("listitem").getByRole("link");
    await expect(links).toHaveCount(0);
    await button.click();
    await expect(links).toHaveCount(courseSlugs.length);
    await expectAccessible(page);

    await page.keyboard.press("Escape");
    await expect(links).toHaveCount(0);
    await expect(button).toBeFocused();

    await button.click();
    await links.filter({ hasText: "AI for Adults" }).click();
    await expect(page).toHaveURL(coursePath("ai-for-adults"));
    await expect(links).toHaveCount(0);
  });

  test("closes when the visitor goes back", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: ": AI Beginner" }).click();
    await expect(page).toHaveURL(coursePath("ai-beginner"));
    const button = page.getByRole("banner").getByRole("button", { name: nav.courses });
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.goBack();

    await expect(page).toHaveURL("/");
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });
});
