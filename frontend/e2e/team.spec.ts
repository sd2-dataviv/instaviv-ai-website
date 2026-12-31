import { readFile } from "node:fs/promises";
import { newVisitor, sendEnquiry } from "./support/enquiry";
import { member, passwordLink, teamUrl } from "./support/stack";
import { choosePassword, signIn } from "./support/team";
import {
  expect,
  expectAccessible,
  expectNoSidewaysScroll,
  expectTapTargets,
  tabTo,
  test,
} from "./support/test";

test("someone who is not signed in sees only the sign-in form", async ({ page }) => {
  await page.goto(`${teamUrl}/team`);

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await expectAccessible(page);
});

test("finds a person by phone in any spelling, by email and by name", async ({
  page,
  teamPage,
}) => {
  const visitor = newVisitor();
  await sendEnquiry(page, visitor);
  await teamPage.goto("/team");
  const search = teamPage.getByLabel("Find by phone, email or name");

  const local = `0${visitor.phone.replace(/\D/g, "").slice(-10)}`;
  for (const text of [local, visitor.email.toUpperCase(), visitor.name.slice(5)]) {
    await search.fill(text);
    await search.press("Enter");
    await expect(teamPage.getByText(`1 found for “${text}”`)).toBeVisible();
    await expect(teamPage.getByRole("heading", { name: visitor.name })).toBeVisible();
    // What was typed is personal and must not end up in an address.
    await expect(teamPage).toHaveURL(`${teamUrl}/team`);
  }
});

test("keeps a colleague's change instead of overwriting it", async ({ page, teamPage }) => {
  const visitor = newVisitor();
  await sendEnquiry(page, visitor);
  await teamPage.goto("/team");
  const colleague = await teamPage.context().newPage();
  await colleague.goto("/team");
  const status = { name: `Status of ${visitor.name}` };

  await colleague.getByRole("combobox", status).selectOption("Contacted");
  await expect(
    colleague.getByRole("listitem").filter({ hasText: visitor.name }).getByText(member.name),
  ).toBeVisible();

  await teamPage.getByRole("combobox", status).selectOption("Closed");
  await expect(
    teamPage.getByText(`${member.name} set this to “Contacted” in the meantime.`),
  ).toBeVisible();
  await expect(teamPage.getByRole("combobox", status)).toHaveValue("contacted");
});

test("downloads what the filter shows, with Hindi names", async ({ page, teamPage }) => {
  const child = newVisitor("आशा");
  const adult = newVisitor("Ravi");
  await sendEnquiry(page, child, "ai-for-kids");
  await sendEnquiry(page, adult, "ai-for-adults");
  await teamPage.goto("/team");
  await expect(teamPage.getByRole("heading", { name: adult.name })).toBeVisible();

  await teamPage.getByLabel("Course", { exact: true }).selectOption("AI for Kids");
  await expect(teamPage.getByRole("heading", { name: adult.name })).toBeHidden();
  await expect(teamPage.getByRole("heading", { name: child.name })).toBeVisible();

  const started = teamPage.waitForEvent("download");
  await teamPage.getByRole("button", { name: "Download CSV" }).click();
  const download = await started;
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  const file = await readFile(await download.path(), "utf8");
  // The mark at the start tells Excel that the file is UTF-8. Without it, Hindi names are garbled.
  expect(file.startsWith("\ufeff")).toBe(true);
  expect(file).toContain(child.name);
  expect(file).not.toContain(adult.name);
});

test("works with the keyboard alone", async ({ page, teamPage }) => {
  const visitor = newVisitor();
  await sendEnquiry(page, visitor);
  await teamPage.goto("/team");

  await tabTo(teamPage.getByLabel("Find by phone, email or name"));
  await teamPage.keyboard.type(visitor.email);
  await teamPage.keyboard.press("Enter");
  const status = teamPage.getByRole("combobox", { name: `Status of ${visitor.name}` });
  await expect(status).toBeVisible();
  await tabTo(status);
  await teamPage.keyboard.type("En");
  await expect(status).toHaveValue("enrolled");
  await expect(teamPage.getByRole("listitem").getByText(member.name)).toBeVisible();

  await tabTo(teamPage.getByRole("button", { name: "Back to all enquiries" }));
  await teamPage.keyboard.press("Enter");
  await expect(teamPage.getByRole("radio", { name: "All", exact: true })).toBeVisible();
});

test("fits on a phone", async ({ page, teamPage }) => {
  await sendEnquiry(page, newVisitor());
  for (const width of [1280, 360]) {
    await teamPage.setViewportSize({ width, height: 740 });
    await teamPage.goto("/team");
    await expect(teamPage.getByRole("combobox", { name: /^Status of/ }).first()).toBeVisible();
    await expectNoSidewaysScroll(teamPage);
    await expectAccessible(teamPage);
  }
  await expectTapTargets(teamPage);
});

test("after signing out nothing is left to see, also in another window", async ({ page }) => {
  const visitor = newVisitor();
  await sendEnquiry(page, visitor);
  const other = await page.context().newPage();
  await other.goto(`${teamUrl}/team`);
  await expect(other.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await signIn(page);
  await expect(page.getByRole("heading", { name: visitor.name })).toBeVisible();
  await expect(other.getByRole("heading", { name: visitor.name })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(other.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(other.getByText(visitor.name)).toBeHidden();

  await page.goBack();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByText(visitor.name)).toBeHidden();
});

test("closing the window signs out, also while a change is still being saved", async ({ page }) => {
  const visitor = newVisitor();
  await sendEnquiry(page, visitor);
  await signIn(page);
  const isChange = (method: string) => method === "PATCH";
  // The answer to the change never comes, as with a bad connection.
  await page.route("**/api/v1/enquiries/*", (route) =>
    isChange(route.request().method()) ? undefined : route.fallback(),
  );
  await page.getByRole("combobox", { name: `Status of ${visitor.name}` }).selectOption("Contacted");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Signing out" })).toBeVisible();

  const next = await page.context().newPage();
  await page.close({ runBeforeUnload: true });
  await expect(async () => {
    await next.goto(`${teamUrl}/team`);
    await expect(next.getByRole("heading", { name: "Sign in" })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
});

test("a new password signs a colleague out who used the same browser", async ({ page }) => {
  // Not with `teamPage`: this ends the session, and all other tests share that one.
  await signIn(page);
  await expect(page.getByText(member.name).first()).toBeVisible();
  const newMember = await page.context().newPage();
  await choosePassword(newMember, passwordLink(newVisitor().email, "New Member"));

  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  // Otherwise the new member would work under the name of the colleague.
  await newMember.getByRole("link", { name: "Go to sign-in" }).click();
  await expect(newMember.getByRole("heading", { name: "Sign in" })).toBeVisible();
});
