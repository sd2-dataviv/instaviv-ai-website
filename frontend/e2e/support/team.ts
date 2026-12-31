import { type Page } from "@playwright/test";
import { member, teamUrl } from "./stack";
import { expect } from "./test";

/** Chooses a password with a one-time link. */
export async function choosePassword(page: Page, link: string, password = member.password) {
  await page.goto(link);
  await page.getByLabel("New password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
}

/** Opens the team page and signs in as the test member. */
export async function signIn(page: Page) {
  await page.goto(`${teamUrl}/team`);
  await page.getByLabel("Email address").fill(member.email);
  await page.getByLabel("Password").fill(member.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Enquiries" })).toBeVisible();
}
