import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startAnalytics } from "@/lib/analytics";
import { currentCampaign } from "@/lib/campaign";
import { VisitTracking } from "./visit-tracking";

vi.mock("@/lib/analytics", () => ({ startAnalytics: vi.fn() }));

const settings = { siteUrl: "https://enroll.example.in", gaId: "G-TEST" };

function visit(address: string, before = "") {
  window.history.replaceState(null, "", address);
  const referrer = before && window.location.origin + before;
  vi.spyOn(document, "referrer", "get").mockReturnValue(referrer);
  render(<VisitTracking {...settings} />);
}

describe("start of a visit", () => {
  afterEach(() => vi.restoreAllMocks());

  it("remembers the campaign in the address, which Google reads itself", () => {
    visit("/?utm_source=instagram", "/?utm_source=older");
    expect(currentCampaign()).toEqual({ utm_source: "instagram" });
    expect(startAnalytics).toHaveBeenLastCalledWith({ ...settings, campaign: null });
  });

  it("takes the campaign from the page that the visitor left too early, and tells Google", () => {
    const campaign = { utm_source: "newsletter" };
    visit("/enroll?course=ai-for-kids", "/?utm_source=newsletter");
    expect(currentCampaign()).toEqual(campaign);
    expect(startAnalytics).toHaveBeenLastCalledWith({ ...settings, campaign });
  });
});
