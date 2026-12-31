import { locales } from "@/i18n/config";
import { localePath, paths } from "@/i18n/paths";
import { contents } from "./support/pages";
import { expect, test } from "./support/test";

for (const locale of locales) {
  test(`the first screen says who it is for and where to go, ${locale}`, async ({ page }) => {
    const { common, home } = contents[locale];
    await page.goto(localePath(locale, paths.home));

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      `${home.hero.title} ${home.hero.subtitle}`,
    );
    const main = page.getByRole("main");
    const courses = main.getByRole("link", { name: common.nav.exploreCourses }).first();
    const finder = main.getByRole("link", { name: common.nav.findMyCourse }).first();
    await expect(courses).toBeInViewport({ ratio: 1 });
    await expect(finder).toBeInViewport({ ratio: 1 });
    await finder.click();
    await expect(page).toHaveURL(localePath(locale, paths.finder));
  });
}

test("five courses appear in three groups", async ({ page }) => {
  await page.goto("/");

  const groups = page.locator("#courses ul", { has: page.getByRole("article") });
  await expect(groups).toHaveCount(3);
  for (const name of Object.values(contents.en.common.audiences)) {
    await expect(
      page.locator("#courses").getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  await expect(groups.nth(0).getByRole("heading")).toHaveText(["AI for Kids"]);
  await expect(groups.nth(1).getByRole("heading")).toHaveText([
    "Beginner",
    "Intermediate",
    "Advanced",
  ]);
  await expect(groups.nth(2).getByRole("heading")).toHaveText(["AI for Adults"]);
});

// These links have been shared on Instagram and lead to parts of the old page.
for (const [anchor, title] of [
  ["courses", "Find your AI learning path"],
  ["faq", "Questions people ask"],
  ["signup", "Ready to start?"],
] as const) {
  test(`the old link /#${anchor} still leads to its section`, async ({ page }) => {
    await page.goto(`/#${anchor}`);

    await expect(page.getByRole("heading", { name: title })).toBeInViewport({ ratio: 1 });
  });
}
