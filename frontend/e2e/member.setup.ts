import { member, memberState, passwordLink, teamUrl } from "./support/stack";
import { choosePassword } from "./support/team";
import { expect, test } from "./support/test";

test("a new team member chooses a password and signs in", async ({ page, context }) => {
  const link = passwordLink(member.email, member.name);
  await page.goto(link);
  // Whoever has the link can choose the password, so it must not stay in the address bar.
  await expect(page).toHaveURL(`${teamUrl}/team/password`);
  await page.getByLabel("New password").fill(member.password);
  await page.getByRole("button", { name: "Save password" }).click();
  await page.getByRole("link", { name: "Go to sign-in" }).click();

  await page.getByLabel("Email address").fill(member.email);
  await page.getByLabel("Password").fill(member.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
  await context.storageState({ path: memberState });

  const other = await context.newPage();
  await choosePassword(other, link, "somebody else's password");
  await expect(other.getByText("This link does not work any more.")).toBeVisible();
});
