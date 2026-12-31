import { randomInt } from "node:crypto";
import { type Page } from "@playwright/test";
import { type EnrollContent } from "@/content/types";
import { expect } from "./test";

export interface Visitor {
  readonly name: string;
  readonly phone: string;
  readonly email: string;
}

/** A made-up person, new every time, so that no test finds what another one has sent. */
export function newVisitor(firstName = "Asha"): Visitor {
  const letters = Array.from({ length: 10 }, () => String.fromCharCode(97 + randomInt(26)));
  const surname = letters.join("");
  return {
    name: `${firstName} ${surname}`,
    phone: `+91 9${randomInt(1000, 10_000)} ${randomInt(10_000, 100_000)}`,
    email: `${surname}@example.com`,
  };
}

/** Fills in the enrollment form, except for the course. */
export async function fillIn(page: Page, { form }: EnrollContent, visitor: Visitor) {
  await page.getByLabel(form.labels.name).fill(visitor.name);
  await page.getByLabel(form.labels.phone).fill(visitor.phone);
  await page.getByLabel(form.labels.email).fill(visitor.email);
  await page.getByRole("radio", { name: form.languages.hi }).check();
  await page.getByLabel(form.labels.consent).check();
}

/** Sends an enquiry without the form, for tests about what happens to it afterwards. */
export async function sendEnquiry(page: Page, visitor: Visitor, course = "ai-beginner") {
  const enquiry = {
    ...visitor,
    course,
    preferred_language: "hi",
    consent: true,
    consent_version: "e2e",
    page: "/enroll",
  };
  await page.goto("/robots.txt");
  const status = await page.evaluate(async (body) => {
    const answer = await fetch("/api/v1/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
      body,
    });
    return answer.status;
  }, JSON.stringify(enquiry));
  expect(status, "status of the enquiry").toBe(201);
}
