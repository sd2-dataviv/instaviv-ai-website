import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { fillIn, newVisitor } from "./support/enquiry";
import { expect, test } from "./support/test";

const hindi = "हिंदी";

test("the switch keeps the page, the chosen course and what was typed", async ({ page }) => {
  await page.goto("/enroll?course=ai-for-kids&utm_source=instagram");
  await page.getByLabel(en.enroll.form.labels.name).fill("Asha Verma");
  await page.getByRole("link", { name: hindi }).click();

  await expect(page).toHaveURL("/hi/enroll?course=ai-for-kids&utm_source=instagram");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByLabel(hi.enroll.form.labels.course, { exact: true })).toHaveValue(
    "ai-for-kids",
  );
  await expect(page.getByLabel(hi.enroll.form.labels.name)).toHaveValue("Asha Verma");

  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/enroll?course=ai-for-kids&utm_source=instagram");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("a visitor stays in Hindi from the first page to the confirmation", async ({
  page,
  teamPage,
}) => {
  const visitor = newVisitor("आशा");
  await page.goto("/hi");
  await page.getByRole("link", { name: ": AI for Kids" }).click();
  await page
    .getByRole("link", { name: hi.coursePage.enrollIn.replace("{course}", "AI for Kids") })
    .first()
    .click();
  await expect(page).toHaveURL("/hi/enroll?course=ai-for-kids");
  await fillIn(page, hi.enroll, visitor);
  await page.getByRole("button", { name: hi.enroll.form.submit }).click();
  await expect(page.getByRole("heading", { name: hi.enroll.success.title })).toBeVisible();

  await teamPage.goto("/team");
  const row = teamPage.getByRole("listitem").filter({ hasText: visitor.name });
  await expect(row).toContainText("AI for Kids");
});
