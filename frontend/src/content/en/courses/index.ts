import { type CourseSlug } from "@/lib/courses";
import { type CourseContent } from "../../types";
import { adults } from "./adults";
import { advanced } from "./advanced";
import { beginner } from "./beginner";
import { intermediate } from "./intermediate";
import { kids } from "./kids";

/** The topics expand the "proposed learning focus" of the proposal. See docs/CONTENT_TO_CONFIRM.md. */
export const courses: Record<CourseSlug, CourseContent> = {
  "ai-for-kids": kids,
  "ai-beginner": beginner,
  "ai-intermediate": intermediate,
  "ai-advanced": advanced,
  "ai-for-adults": adults,
};
