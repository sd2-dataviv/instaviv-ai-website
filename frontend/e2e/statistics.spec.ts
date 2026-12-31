import { expect, test } from "./support/test";

/** Where Google's scripts report to. The scripts are not there in the tests, so this asks itself. */
const collectors = [
  "www.google-analytics.com",
  "region1.google-analytics.com",
  "analytics.google.com",
  "region1.analytics.google.com",
  "www.google.com",
];

test("the content policy lets statistics out and nothing else", async ({ page, watch }) => {
  await page.goto("/");
  const send = (host: string) =>
    page.evaluate(
      (address) =>
        fetch(address, { method: "POST", mode: "no-cors" }).then(
          () => "sent",
          () => "refused",
        ),
      `https://${host}/g/collect?v=2`,
    );

  for (const host of collectors) expect(await send(host), host).toBe("sent");
  // Anybody can have a script or a form there, so what visitors type could be sent to it.
  for (const host of ["script.google.com", "docs.google.com", "example.com"]) {
    expect(await send(host), host).toBe("refused");
  }
  expect(watch.problems.splice(0).join()).toContain("Content Security Policy");
});
