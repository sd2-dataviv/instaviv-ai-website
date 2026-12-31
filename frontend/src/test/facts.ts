import { type CourseFacts } from "@/content/facts";
import { type CourseSlug } from "@/lib/courses";

/**
 * Made-up answers, so that the tests stay right when the owner confirms the real ones:
 * `vi.mock("@/content/facts", () => import("@/test/facts"));`
 */
const ask = { status: "ask" } as const;
const yes = { status: "confirmed", value: true } as const;

export const openFacts: CourseFacts = {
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

export const courseFacts: Record<CourseSlug, CourseFacts> = {
  "ai-for-kids": openFacts,
  "ai-beginner": {
    ...openFacts,
    price: { status: "confirmed", value: 4999 },
    certificate: yes,
    selfPaced: yes,
    outlineApproved: true,
  },
  "ai-intermediate": openFacts,
  "ai-advanced": openFacts,
  "ai-for-adults": openFacts,
};
