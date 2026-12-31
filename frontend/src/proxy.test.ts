// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { proxy } from "./proxy";

const open = () => proxy(new NextRequest("https://team.example.com/team"));
const policyOf = (response: Response) => response.headers.get("Content-Security-Policy") ?? "";
const nonceOf = (policy: string) => /script-src [^;]*'nonce-([^']+)'/.exec(policy)?.[1];

it("allows only our own files and scripts with this request's nonce", () => {
  const policy = policyOf(open());
  expect(nonceOf(policy)).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  expect(policy).toContain("default-src 'self'");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|https?:/);
});

it("uses a new nonce for every request and tells Next.js", () => {
  const [first, second] = [open(), open()];
  expect(nonceOf(policyOf(first))).not.toBe(nonceOf(policyOf(second)));
  // Next.js reads the nonce from the request that the proxy passes on.
  expect(first.headers.get("x-middleware-request-content-security-policy")).toBe(policyOf(first));
});

it("keeps the page out of caches and search engines", () => {
  const { headers } = open();
  expect(headers.get("Cache-Control")).toBe("no-store");
  expect(headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
});
