import { expect, it } from "vitest";
import { locales } from "@/i18n/config";
import sitemap from "./sitemap";

it("lists every page once in each language, with its translations", () => {
  const pages = sitemap();
  const addresses = pages.map(({ url }) => url);
  expect(new Set(addresses).size).toBe(addresses.length);
  // Nine pages and five courses.
  expect(addresses).toHaveLength(14 * locales.length);
  expect(addresses).toContain("http://localhost:3000/");
  expect(addresses).toContain("http://localhost:3000/courses/ai-for-kids");
  for (const { url, alternates } of pages) {
    expect(Object.keys(alternates?.languages ?? {})).toEqual([...locales]);
    expect(Object.values(alternates?.languages ?? {})).toContain(url);
  }
});
