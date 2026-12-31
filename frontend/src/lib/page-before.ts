/**
 * The page of this site that this one was loaded from. Links normally change the page without
 * loading it. The browser does load it when a visitor taps before the scripts are ready, or opens
 * the link in a new tab. What stood after `?` in the first address is then left behind.
 */
export function pageBefore(): URL | null {
  const { referrer } = document;
  const [load] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  // The browser still names it after a reload, but the visitor has gone on since then.
  if (load && load.type !== "navigate") return null;
  return referrer.startsWith(`${window.location.origin}/`) ? new URL(referrer) : null;
}
