import { type CourseSlug } from "@/lib/courses";

/**
 * A statement about a course that the owner has to confirm before the site may make it.
 * An open fact has no value, so nothing can be published by accident: pages show "Ask us" instead.
 * Open items are tracked in `docs/CONTENT_TO_CONFIRM.md`.
 */
export type Fact<T> =
  { readonly status: "confirmed"; readonly value: T } | { readonly status: "ask" };

const ask = { status: "ask" } as const;

export function confirmed<T>(value: T): Fact<T> {
  return { status: "confirmed", value };
}

/** Languages a course can be taught in. The labels are in `common.languages`. */
export type TeachingLanguage = "en" | "hi";

export interface CourseFacts {
  /** Course fee in rupees. */
  readonly price: Fact<number>;
  /** Without `to`: "30+". */
  readonly age: Fact<{ readonly from: number; readonly to?: number }>;
  readonly effort: Fact<{ readonly weeks: number; readonly hoursPerWeek: number }>;
  readonly languages: Fact<readonly TeachingLanguage[]>;
  readonly certificate: Fact<boolean>;
  readonly codingNeeded: Fact<boolean>;
  /** Claimed for the young-adult courses only (proposal, sections 1 and 2). */
  readonly selfPaced: Fact<true>;
  /** Claimed for the young-adult courses only (proposal, sections 1 and 2). */
  readonly assistant: Fact<true>;
  /** Until this is true, the page says that the outline is a plan and not the final syllabus. */
  readonly outlineApproved: boolean;
}

const open: CourseFacts = {
  price: ask,
  age: ask,
  effort: ask,
  languages: ask,
  certificate: ask,
  codingNeeded: ask,
  selfPaced: ask,
  assistant: ask,
  outlineApproved: false,
};

const youngAdult: CourseFacts = {
  ...open,
  selfPaced: confirmed(true),
  assistant: confirmed(true),
};

/**
 * To publish a fact, add it to the course: `"ai-for-kids": { ...open, price: confirmed(4999) }`,
 * and to the list in `claims.test.ts`. Every page and every language updates itself.
 */
export const courseFacts: Record<CourseSlug, CourseFacts> = {
  "ai-for-kids": { ...open },
  "ai-beginner": { ...youngAdult },
  "ai-intermediate": { ...youngAdult },
  "ai-advanced": { ...youngAdult },
  "ai-for-adults": {
    ...open,
    // Both from the proposal: "Parents and adults (30+)" and "No-code AI literacy".
    age: confirmed({ from: 30 }),
    codingNeeded: confirmed(false),
  },
};
