/** The five courses, in the order in which they are shown. */
export const courseSlugs = [
  "ai-for-kids",
  "ai-beginner",
  "ai-intermediate",
  "ai-advanced",
  "ai-for-adults",
] as const;

export type CourseSlug = (typeof courseSlugs)[number];

/** Who a course is for. Visitors choose by this, not by technical level. */
export type Audience = "kids" | "young-adults" | "adults";

export const youngAdultCourses = [
  "ai-beginner",
  "ai-intermediate",
  "ai-advanced",
] as const satisfies readonly CourseSlug[];

export const courseAudience: Record<CourseSlug, Audience> = {
  "ai-for-kids": "kids",
  "ai-beginner": "young-adults",
  "ai-intermediate": "young-adults",
  "ai-advanced": "young-adults",
  "ai-for-adults": "adults",
};

export function isCourseSlug(value: unknown): value is CourseSlug {
  return typeof value === "string" && (courseSlugs as readonly string[]).includes(value);
}
