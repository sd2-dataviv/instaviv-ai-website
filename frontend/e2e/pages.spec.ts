import { type Page } from "@playwright/test";
import { site } from "@/content/site";
import { type Locale, localeNames, locales } from "@/i18n/config";
import { localePath, paths, type PublicPath } from "@/i18n/paths";
import { contents, metaOf, publicPages } from "./support/pages";
import { publicUrl } from "./support/stack";
import {
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  expectTapTargets,
  test,
} from "./support/test";

const addressOf = (locale: Locale, path: PublicPath) =>
  new URL(localePath(locale, path), publicUrl).href.replace(/\/$/, "");

/** What search engines and chat apps read. */
function headOf(page: Page) {
  const tags = [
    'meta[name="description"]',
    'meta[name="robots"]',
    'meta[property="og:image"]',
    'link[rel="canonical"]',
    "link[hreflang]",
  ];
  return page.evaluate(
    (selector) =>
      Object.fromEntries(
        [...document.head.querySelectorAll(selector)].map((tag) => [
          ["name", "property", "hreflang", "rel"].flatMap(
            (name) => tag.getAttribute(name) ?? [],
          )[0],
          tag.getAttribute("content") ?? tag.getAttribute("href"),
        ]),
      ),
    tags.join(),
  );
}

for (const locale of locales) {
  for (const path of publicPages) {
    test(`${localeNames[locale]} ${path}`, async ({ page, isMobile }) => {
      const response = await page.goto(localePath(locale, path));

      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const { title, description } = metaOf(contents[locale])[path];
      await expect(page).toHaveTitle(path === paths.home ? title : `${title} | ${site.name}`);
      // Nothing about robots: every public page may be found.
      expect(await headOf(page)).toEqual({
        description,
        canonical: addressOf(locale, path),
        en: addressOf("en", path),
        hi: addressOf("hi", path),
        "x-default": addressOf("en", path),
        "og:image": `${publicUrl}/share-${locale}.jpg`,
      });
      const other = locale === "en" ? "hi" : "en";
      await expect(page.getByRole("banner").locator(`a[hreflang=${other}]`)).toHaveAttribute(
        "href",
        localePath(other, path),
      );
      await expectNoSidewaysScroll(page);
      await expectAccessible(page);
      if (isMobile) await expectTapTargets(page);
    });
  }
}

test("search engines find every page, and chat apps a picture", async ({ page }) => {
  const rules = await page.goto("/robots.txt");
  expect(await rules?.text()).toMatch(/Allow: \/\n/);
  expect(await rules?.text()).not.toContain("Disallow");

  const sitemap = await page.evaluate(async () => (await fetch("/sitemap.xml")).text());
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => address);
  const expected = locales.flatMap((locale) => publicPages.map((path) => addressOf(locale, path)));
  expect(listed.map((address) => address?.replace(/\/$/, "")).sort()).toEqual(expected.sort());

  for (const locale of locales) {
    const picture = await page.goto(`/share-${locale}.jpg`);
    expect(picture?.status()).toBe(200);
    expect(picture?.headers()["content-type"]).toBe("image/jpeg");
  }
});

test("an English address with /en leads to the one without", async ({ page }) => {
  await page.goto("/en/enroll?course=ai-for-kids");
  await expect(page).toHaveURL("/enroll?course=ai-for-kids");
});

test("an unknown address helps on", async ({ page }) => {
  const response = await page.goto("/courses/ai-for-pets");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "All courses" }).first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const locale of locales) {
    test(`every page can be read, ${localeNames[locale]}`, async ({ page }) => {
      // The form has a test of its own.
      for (const path of publicPages.filter((path) => path !== paths.enroll)) {
        await page.goto(localePath(locale, path));
        await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
        const text = await page.getByRole("main").innerText();
        expect(text.length, `letters on ${path}`).toBeGreaterThan(250);
      }
    });
  }
});
