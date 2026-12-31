import { type Audience } from "@/lib/courses";
import { type TeachingLanguage } from "../facts";
import { type FactKey, type Heading, type PageMeta } from "./shared";

export interface CommonContent {
  readonly backedBy: string;
  readonly skipToContent: string;
  readonly nav: {
    readonly label: string;
    readonly courses: string;
    readonly allCourses: string;
    readonly howItWorks: string;
    readonly aiLabs: string;
    readonly faq: string;
    readonly exploreCourses: string;
    readonly findMyCourse: string;
    readonly notSure: string;
    readonly enroll: string;
    readonly menu: string;
    readonly openMenu: string;
    readonly closeMenu: string;
    readonly language: string;
  };
  readonly breadcrumbs: { readonly label: string; readonly home: string };
  readonly audiences: Record<Audience, string>;
  readonly languages: Record<TeachingLanguage, string>;
  readonly facts: {
    readonly title: string;
    readonly labels: Record<FactKey, string>;
    /** Stands in for a value that is not confirmed. */
    readonly ask: string;
    readonly askTitle: string;
    readonly askNote: string;
    readonly price: string;
    readonly ageFrom: string;
    readonly ageRange: string;
    readonly effort: string;
    readonly yes: string;
    readonly no: string;
    readonly codingNeeded: string;
    readonly codingNotNeeded: string;
  };
  readonly contact: {
    readonly call: string;
    readonly whatsapp: string;
    readonly email: string;
  };
  readonly footer: {
    readonly about: string;
    readonly courses: string;
    readonly learn: string;
    readonly contact: string;
    readonly follow: string;
    readonly privacy: string;
    readonly rights: string;
  };
}

export interface HomeContent {
  readonly meta: PageMeta;
  readonly hero: Heading & { readonly subtitle: string; readonly imageAlt: string };
  readonly benefits: {
    readonly language: string;
    readonly practical: string;
    readonly selfPaced: string;
    readonly assistant: string;
    /** Marks the two benefits that belong to the young-adult courses only. */
    readonly youngAdultsOnly: string;
  };
  readonly courses: Heading;
  readonly finder: Heading;
  readonly learning: Heading & { readonly steps: readonly Heading[]; readonly link: string };
  readonly language: Heading & {
    readonly steps: readonly string[];
    readonly sampleQuestion: string;
  };
  readonly assistant: Heading;
  readonly action: Heading & { readonly more: string };
  readonly labs: Heading & { readonly link: string };
  readonly testimonials: Heading;
  readonly faq: Heading & { readonly link: string };
  readonly enroll: Heading & { readonly choose: string; readonly talk: string };
}
