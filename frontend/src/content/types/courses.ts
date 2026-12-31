import { type youngAdultCourses } from "@/lib/courses";
import { type FaqItem, type Heading, type PageMeta } from "./shared";

type YoungAdultCourse = (typeof youngAdultCourses)[number];

export interface CourseContent {
  readonly name: string;
  /** Short name next to the other young-adult levels: "Beginner". */
  readonly shortName: string;
  readonly audience: string;
  readonly tagline: string;
  readonly cardAction: string;
  readonly summary: string;
  /** One sentence for the course finder's result. */
  readonly recommendation: string;
  readonly forWhom: readonly string[];
  readonly prerequisites: string;
  readonly goals: readonly string[];
  readonly outline: readonly Heading[];
  readonly method: string;
  readonly faq: readonly FaqItem[];
  readonly meta: PageMeta;
}

/** Headings and buttons that all five course pages share. `{course}` is the course name. */
export interface CoursePageContent {
  readonly forWhom: string;
  readonly prerequisites: string;
  readonly goals: string;
  readonly goalsIntro: string;
  readonly outline: string;
  /** Shown until the owner has approved the outline. */
  readonly outlineNote: string;
  readonly method: string;
  readonly activity: string;
  readonly activityText: string;
  readonly faq: string;
  readonly enrollIn: string;
  readonly tryActivity: string;
  readonly closing: Heading;
  readonly levels: string;
  readonly thisLevel: string;
}

export interface CoursesContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly compare: Heading;
  readonly topics: string;
  readonly view: string;
}

export interface YoungAdultsContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly shared: Heading;
  readonly compare: Heading;
  readonly rows: {
    readonly start: string;
    readonly topics: string;
    readonly projects: string;
  };
  /** Completes the sentence "Start here if …" for each level. */
  readonly startHere: Record<YoungAdultCourse, string>;
  readonly projects: Record<YoungAdultCourse, string>;
}

export interface FinderContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly who: {
    readonly question: string;
    readonly answers: Record<"child" | "young-adult" | "adult", string>;
  };
  readonly familiarity: {
    readonly question: string;
    readonly answers: Record<"new" | "basics" | "advanced", string>;
  };
  readonly result: string;
  readonly view: string;
  readonly compareLevels: string;
  readonly seeAll: string;
  readonly again: string;
  readonly prompt: string;
}
