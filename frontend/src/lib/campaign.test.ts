import { beforeEach, describe, expect, it, vi } from "vitest";

/** A fresh copy of the module, as after a page load. */
async function pageLoad() {
  vi.resetModules();
  return import("./campaign");
}

describe("campaign of the visit", () => {
  beforeEach(() => sessionStorage.clear());

  it("is remembered on other pages and after a reload", async () => {
    const campaign = {
      utm_source: "instagram",
      utm_medium: "story",
      utm_campaign: "kids",
      utm_term: "robots",
      utm_content: "blue & green",
    };
    const landing = await pageLoad();
    landing.rememberCampaign(`?${new URLSearchParams({ ...campaign, fbclid: "abc" })}`);
    landing.rememberCampaign("?course=ai-for-kids");
    const later = await pageLoad();
    expect(later.currentCampaign()).toEqual(campaign);
  });

  it("is replaced as a whole by a newer one", async () => {
    const { currentCampaign, rememberCampaign } = await pageLoad();
    rememberCampaign("?utm_source=instagram&utm_campaign=kids");
    rememberCampaign("?utm_source=newsletter");
    expect(currentCampaign()).toEqual({ utm_source: "newsletter" });
  });

  it("is given back when the address names one", async () => {
    const { rememberCampaign } = await pageLoad();
    expect(rememberCampaign("?utm_source=instagram&fbclid=abc")).toEqual({
      utm_source: "instagram",
    });
    expect(rememberCampaign("?course=ai-for-kids")).toBeNull();
    expect(rememberCampaign(undefined)).toBeNull();
  });

  it("is empty for visitors who came by themselves", async () => {
    const { currentCampaign, rememberCampaign } = await pageLoad();
    rememberCampaign("?utm_source=%20");
    expect(currentCampaign()).toEqual({});
  });

  it("still works until a reload when the browser blocks storage", async () => {
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const { currentCampaign, rememberCampaign } = await pageLoad();
    rememberCampaign("?utm_source=instagram");
    expect(currentCampaign()).toEqual({ utm_source: "instagram" });
    blocked.mockRestore();
  });
});
