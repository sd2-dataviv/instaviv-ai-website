import { type CourseSlug } from "@/lib/courses";
import { type ActivitiesContent, type AssistantContent } from "./activities";
import { type CommonContent, type HomeContent } from "./common";
import {
  type CourseContent,
  type CoursePageContent,
  type CoursesContent,
  type FinderContent,
  type YoungAdultsContent,
} from "./courses";
import {
  type EnrollContent,
  type HowItWorksContent,
  type LabsContent,
  type PrivacyContent,
} from "./pages";
import { type FaqItem, type Heading, type PageMeta } from "./shared";

export * from "./activities";
export * from "./common";
export * from "./courses";
export * from "./pages";
export * from "./shared";

export interface Content {
  readonly common: CommonContent;
  readonly home: HomeContent;
  readonly courses: Record<CourseSlug, CourseContent>;
  readonly coursePage: CoursePageContent;
  readonly coursesPage: CoursesContent;
  readonly youngAdults: YoungAdultsContent;
  readonly finder: FinderContent;
  readonly assistant: AssistantContent;
  readonly activities: ActivitiesContent;
  readonly howItWorks: HowItWorksContent;
  readonly labs: LabsContent;
  readonly faq: {
    readonly meta: PageMeta;
    readonly heading: Heading;
    readonly items: readonly FaqItem[];
    /** Below the answers, above the ways to contact us. */
    readonly more: string;
  };
  readonly enroll: EnrollContent;
  readonly privacy: PrivacyContent;
}
