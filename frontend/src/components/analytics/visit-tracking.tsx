"use client";

import { useEffect } from "react";
import { type AnalyticsSettings, startAnalytics } from "@/lib/analytics";
import { rememberCampaign } from "@/lib/campaign";
import { pageBefore } from "@/lib/page-before";

/** Remembers the campaign of the visit and starts the statistics. Shows nothing. */
export function VisitTracking({ siteUrl, gaId, gtmId }: Omit<AnalyticsSettings, "campaign">) {
  useEffect(() => {
    const inAddress = rememberCampaign(window.location.search);
    // A visitor who taps a link before the scripts are ready leaves the campaign behind.
    const leftBehind = inAddress ? null : rememberCampaign(pageBefore()?.search);
    startAnalytics({ siteUrl, gaId, gtmId, campaign: leftBehind });
  }, [siteUrl, gaId, gtmId]);
  return null;
}
