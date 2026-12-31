/**
 * Google Analytics 4 and Tag Manager. They start only on the real site address, so development and
 * trial runs never reach the real reports. Never send names, phone numbers or email addresses here.
 */

import { type Campaign } from "./campaign";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export interface AnalyticsSettings {
  readonly siteUrl: string;
  readonly gaId?: string;
  readonly gtmId?: string;
  /** Only if the address does not name it. Google reads the address itself. */
  readonly campaign?: Campaign | null;
}

/** `generate_lead` has the name and the form of the old page, so its reports continue. */
type EventName =
  "select_course" | "course_finder_start" | "course_finder_complete" | "generate_lead";
type EventValues = Readonly<Record<string, string>>;

/** What Google calls the values of a campaign link. */
const campaignFields = [
  ["campaign_source", "utm_source"],
  ["campaign_medium", "utm_medium"],
  ["campaign_name", "utm_campaign"],
  ["campaign_term", "utm_term"],
  ["campaign_content", "utm_content"],
] as const;

let state: "waiting" | "on" | "off" = "waiting";
/** Events that happen before the scripts are asked for, for example on a direct link to the form. */
let early: [EventName, EventValues][] = [];

const layer = () => (window.dataLayer ??= []);

function gtag(...command: unknown[]): void;
function gtag() {
  // gtag.js understands only the `arguments` object, not an array.
  // eslint-disable-next-line prefer-rest-params
  layer().push(arguments);
}

function load(source: string): void {
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/${source}`;
  document.head.append(script);
}

function forGoogle(campaign: Campaign | null | undefined): EventValues {
  return Object.fromEntries(
    campaignFields.flatMap(([field, name]) => {
      const value = campaign?.[name];
      return value ? [[field, value]] : [];
    }),
  );
}

function send(name: EventName, values: EventValues): void {
  gtag("event", name, values);
  layer().push({ event: name, ...values });
}

export function startAnalytics({ siteUrl, gaId, gtmId, campaign }: AnalyticsSettings): void {
  if (state !== "waiting") return;
  state = window.location.origin === siteUrl && (gaId || gtmId) ? "on" : "off";
  if (state === "on") {
    if (gtmId) {
      layer().push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`gtm.js?id=${gtmId}`);
    }
    if (gaId) {
      gtag("js", new Date());
      gtag("config", gaId, forGoogle(campaign));
      load(`gtag/js?id=${gaId}`);
    }
    early.forEach(([name, values]) => send(name, values));
  }
  early = [];
}

export function track(name: EventName, values: EventValues = {}): void {
  if (state === "on") send(name, values);
  if (state === "waiting") early.push([name, values]);
}
