import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

/** Opens an address as the browser does, so with fresh scripts. */
async function load(address: string, { from = "" } = {}) {
  const referrer = from && window.location.origin + from;
  vi.spyOn(document, "referrer", "get").mockReturnValue(referrer);
  vi.resetModules();
  vi.doMock("next/navigation", () => import("@/test/navigation"));
  const { goTo, router } = await import("@/test/navigation");
  const { LanguageSwitch } = await import("./language-switch");
  goTo(address);
  const current = address.startsWith("/hi") ? "hi" : "en";
  const { rerender } = render(<LanguageSwitch current={current} label="Language" />);
  const follow = (link: string) => {
    goTo(link);
    rerender(<LanguageSwitch current={current} label="Language" />);
  };
  return { follow, replace: router.replace };
}

describe("language switch", () => {
  afterEach(() => vi.restoreAllMocks());

  it("leads to the same page in the other language", async () => {
    const { replace } = await load("/courses/ai-for-kids");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/hi/courses/ai-for-kids");
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    ["/hi/enroll", "/enroll?course=ai-for-kids", "/hi/enroll?course=ai-for-kids"],
    ["/enroll", "/hi/enroll?course=ai-for-kids", "/enroll?course=ai-for-kids"],
    ["/hi", "/?utm_source=instagram", "/hi?utm_source=instagram"],
  ])("on %s, brings along what a tap on %s left behind", async (address, from, complete) => {
    const { replace } = await load(address, { from });
    expect(replace).toHaveBeenCalledExactlyOnceWith(complete, { scroll: false });
  });

  it.each([
    ["another page", "/hi/faq", "/enroll?course=ai-for-kids"],
    ["the same language", "/enroll", "/enroll?course=ai-for-kids"],
    ["an address that names a course", "/hi/enroll?course=ai-beginner", "/enroll?course=x"],
    ["a page without a choice", "/hi/enroll", "/enroll"],
  ])("changes nothing on %s", async (_case, address, from) => {
    const { replace } = await load(address, { from });
    expect(replace).not.toHaveBeenCalled();
  });

  it("does it once, not for a later link to the empty form", async () => {
    const { follow, replace } = await load("/hi/enroll", { from: "/enroll?course=ai-for-kids" });
    follow("/hi/faq");
    follow("/hi/enroll");
    expect(replace).toHaveBeenCalledOnce();
  });
});
