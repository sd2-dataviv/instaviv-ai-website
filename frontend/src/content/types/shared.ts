/**
 * The shape of all copy. Every language fills in the same shape, so a missing translation is a
 * compile error. Texts are plain strings; `{name}` marks a value that `fill()` puts in.
 */

export interface Heading {
  readonly title: string;
  readonly text: string;
}

export interface PageMeta {
  /** Without the site name, which is added to every title. */
  readonly title: string;
  readonly description: string;
}

/** Facts whose answer differs by course and that visitors ask about most. */
export const factKeys = [
  "price",
  "age",
  "effort",
  "languages",
  "certificate",
  "codingNeeded",
  "selfPaced",
  "assistant",
] as const;

export type FactKey = (typeof factKeys)[number];

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
  /** Adds the current value for each course below the answer, so the answer never goes stale. */
  readonly fact?: FactKey;
}
