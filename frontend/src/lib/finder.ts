import { type CourseSlug } from "./courses";

export const learners = ["child", "young-adult", "adult"] as const;
export type Learner = (typeof learners)[number];

export const familiarities = ["new", "basics", "advanced"] as const;
export type Familiarity = (typeof familiarities)[number];

const youngAdultLevel: Record<Familiarity, CourseSlug> = {
  new: "ai-beginner",
  basics: "ai-intermediate",
  advanced: "ai-advanced",
};

/** Only young adults are asked how familiar they are with AI. */
export function needsFamiliarity(learner: Learner | null): boolean {
  return learner === "young-adult";
}

/**
 * The decision table from the proposal (section 3) and the requirement (criterion 3).
 * Returns null while an answer is missing.
 */
export function recommendCourse(
  learner: Learner | null,
  familiarity: Familiarity | null,
): CourseSlug | null {
  if (learner === "child") return "ai-for-kids";
  if (learner === "adult") return "ai-for-adults";
  if (learner === "young-adult" && familiarity) return youngAdultLevel[familiarity];
  return null;
}
