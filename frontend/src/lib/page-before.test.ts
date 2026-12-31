import { afterEach, describe, expect, it, vi } from "vitest";
import { pageBefore } from "./page-before";

const cameFrom = (address: string) =>
  vi.spyOn(document, "referrer", "get").mockReturnValue(address);

describe("page before this one", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is known with everything that stood in its address", () => {
    cameFrom(`${window.location.origin}/enroll?course=ai-for-kids`);
    expect(pageBefore()).toMatchObject({ pathname: "/enroll", search: "?course=ai-for-kids" });
  });

  it.each([
    ["a visitor who typed the address", ""],
    ["another website", "https://l.instagram.com/?utm_source=somebody-else"],
    ["an app", "android-app://com.instagram.android/"],
    ["an address that only begins like ours", `${window.location.origin}0/?course=ai-for-kids`],
  ])("does not exist for %s", (_case, address) => {
    cameFrom(address);
    expect(pageBefore()).toBeNull();
  });

  it.each(["reload", "back_forward"])("is not taken from the browser after a %s", (type) => {
    cameFrom(`${window.location.origin}/enroll?course=ai-for-kids`);
    const load = { type } as PerformanceNavigationTiming;
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([load]);
    expect(pageBefore()).toBeNull();
  });
});
