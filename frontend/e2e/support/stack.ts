import { execFileSync } from "node:child_process";

/** The test stack of `deploy/test/stack.sh`: one hostname for visitors, one for the team. */
export const publicUrl = "https://public.test:8443";
export const teamUrl = "https://team.test:8443";

export const member = {
  email: "member@example.com",
  name: "Test Member",
  password: "four words for testing",
};
/** Cookies of the signed-in member. Made by `member.setup.ts` in every run. */
export const memberState = "test-results/member.json";

/** Runs a command of the API, as the person who looks after the server does. */
export function command(...args: string[]): string {
  return execFileSync(
    "docker",
    ["exec", "instaviv-ai-test-api-1", "python", "-m", "app.cli", ...args],
    { encoding: "utf8" },
  );
}

/** A new one-time link, for a new account or for one of an earlier run. */
export function passwordLink(email: string, name: string): string {
  const output = command("list-members").includes(email)
    ? command("reset-password", email)
    : command("add-member", email, name);
  const link = /https:\S+/.exec(output)?.[0];
  if (!link) throw new Error("The command did not print a link.");
  return link;
}
