import { expect, holdScripts, tabTo, test } from "./support/test";

const youngAdult = "A young adult or college student";
const table = [
  { answers: ["My child"], course: "AI for Kids" },
  { answers: ["An adult or working professional"], course: "AI for Adults" },
  { answers: [youngAdult, "Completely new to AI"], course: "AI Beginner" },
  { answers: [youngAdult, "I understand the basics"], course: "AI Intermediate" },
  { answers: [youngAdult, "Ready for advanced concepts"], course: "AI Advanced" },
];

for (const { answers, course } of table) {
  test(`${answers.join(", ")}: ${course}`, async ({ page }) => {
    await page.goto("/find-my-course");
    for (const answer of answers) await page.getByText(answer, { exact: true }).click();

    await page.getByRole("link", { name: `View ${course} course` }).click();
    await expect(page.getByRole("heading", { level: 1, name: course })).toBeVisible();
  });
}

test("counts an answer that was tapped before the scripts were ready", async ({ page }) => {
  const letScriptsThrough = await holdScripts(page);
  await page.goto("/find-my-course", { waitUntil: "commit" });
  await page.getByText("My child", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "My child" })).toBeChecked();

  letScriptsThrough();
  await expect(page.getByRole("link", { name: "View AI for Kids course" })).toBeVisible();
});

test("works with the keyboard alone, also after a change of mind", async ({ page }) => {
  await page.goto("/find-my-course");
  const answer = (name: string) => page.getByRole("radio", { name });
  const result = page.getByRole("link", { name: /^View .* course$/ });

  await tabTo(answer("My child"));
  await page.keyboard.press("Space");
  await expect(result).toHaveText("View AI for Kids course");

  // The arrow keys move between the answers of one question.
  await page.keyboard.press("ArrowDown");
  await expect(answer(youngAdult)).toBeChecked();
  await expect(result).toBeHidden();
  await tabTo(answer("Completely new to AI"));
  await page.keyboard.press("ArrowDown");
  await expect(result).toHaveText("View AI Intermediate course");

  await tabTo(page.getByRole("button", { name: "Start again" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(result).toBeHidden();
  await expect(answer("My child")).toBeFocused();
  await expect(page.getByText("My child", { exact: true })).toBeInViewport({ ratio: 1 });
});
