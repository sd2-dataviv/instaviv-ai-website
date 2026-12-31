import { randomInt } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";
import { publicUrl } from "./e2e/support/stack";

/** The narrowest phone we support (requirement, criterion 16). */
const smallPhone = { width: 360, height: 740 };
const proxyPort = 8444;
/** The limits in Nginx count by address. Every run comes from a new one, so that none waits. */
const block = () => randomInt(0x1_0000).toString(16);
const visitorAddress = `2001:db8:${block()}:${block()}::1`;

/**
 * The tests use the production images behind the real Nginx configuration. Start them first, in the
 * root of the repository: `bash deploy/test/stack.sh up`.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // CI: annotations in the GitHub UI + an HTML report in playwright-report/ (uploaded as an artifact on failure).
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: publicUrl,
    ignoreHTTPSErrors: true,
    proxy: { server: `http://127.0.0.1:${proxyPort}` },
    // Only the test stack believes it (deploy/test/nginx.sh).
    extraHTTPHeaders: { "X-Test-Address": visitorAddress },
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-first-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "node e2e/support/proxy.mjs",
    env: { PORT: String(proxyPort) },
    port: proxyPort,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "member", testMatch: "member.setup.ts" },
    {
      name: "phone",
      use: { ...devices["Pixel 7"], viewport: smallPhone, screen: smallPhone },
      testIgnore: "team.spec.ts",
      dependencies: ["member"],
    },
    // Safari's engine, which every browser on an iPhone uses, also the one inside Instagram.
    { name: "iphone", use: devices["iPhone SE (3rd gen)"], dependencies: ["member"] },
    { name: "desktop", use: devices["Desktop Chrome"], dependencies: ["member"] },
  ],
});
