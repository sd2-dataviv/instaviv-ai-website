import { beforeEach, describe, expect, it, vi } from "vitest";

const ids = { gaId: "G-TEST", gtmId: "GTM-TEST" };

async function pageLoad() {
  vi.resetModules();
  delete window.dataLayer;
  document.head.replaceChildren();
  return import("./analytics");
}

const scripts = () => [...document.head.querySelectorAll("script")].map(({ src }) => src);
/** What was queued, with the `arguments` objects of gtag as arrays. */
const queue = () =>
  (window.dataLayer ?? []).map((entry) =>
    Object.prototype.toString.call(entry) === "[object Arguments]"
      ? Array.from(entry as ArrayLike<unknown>)
      : entry,
  );

describe("analytics", () => {
  let analytics: Awaited<ReturnType<typeof pageLoad>>;
  beforeEach(async () => {
    analytics = await pageLoad();
  });

  it("loads both tags once on the real site", () => {
    const settings = { siteUrl: window.location.origin, ...ids };
    analytics.startAnalytics(settings);
    analytics.startAnalytics(settings);
    expect(scripts()).toEqual([
      "https://www.googletagmanager.com/gtm.js?id=GTM-TEST",
      "https://www.googletagmanager.com/gtag/js?id=G-TEST",
    ]);
    expect(queue()).toContainEqual(["config", "G-TEST", {}]);
  });

  it("names the campaign in Google's words", () => {
    const campaign = {
      utm_source: "instagram",
      utm_medium: "story",
      utm_campaign: "kids",
      utm_term: "robots",
      utm_content: "blue",
    };
    analytics.startAnalytics({ siteUrl: window.location.origin, ...ids, campaign });
    expect(queue()).toContainEqual([
      "config",
      "G-TEST",
      {
        campaign_source: "instagram",
        campaign_medium: "story",
        campaign_name: "kids",
        campaign_term: "robots",
        campaign_content: "blue",
      },
    ]);
  });

  it("reports a lead like the old page did, to both", () => {
    analytics.startAnalytics({ siteUrl: window.location.origin, ...ids });
    analytics.track("generate_lead", { course: "ai-beginner" });
    expect(queue().slice(-2)).toEqual([
      ["event", "generate_lead", { course: "ai-beginner" }],
      { event: "generate_lead", course: "ai-beginner" },
    ]);
  });

  it("keeps an early event and sends it after the setup", () => {
    analytics.track("select_course", { course: "ai-for-kids" });
    expect(window.dataLayer).toBeUndefined();
    analytics.startAnalytics({ siteUrl: window.location.origin, gaId: ids.gaId });
    expect(queue().map((entry) => (Array.isArray(entry) ? entry[0] : "tag manager"))).toEqual([
      "js",
      "config",
      "event",
      "tag manager",
    ]);
  });

  it.each([
    ["another address", { siteUrl: "https://enroll.example.in", ...ids }],
    ["no ids", { siteUrl: window.location.origin }],
  ])("contacts nobody with %s", (_case, settings) => {
    analytics.track("select_course", { course: "ai-for-kids" });
    analytics.startAnalytics(settings);
    analytics.track("generate_lead");
    expect(scripts()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });
});
