import { type CourseSlug } from "@/lib/courses";
import { defaultLocale, type Locale } from "./config";

/** Every public page, without a language prefix. */
export const paths = {
  home: "/",
  courses: "/courses",
  youngAdults: "/courses/ai-for-young-adults",
  finder: "/find-my-course",
  howItWorks: "/how-it-works",
  aiLabs: "/ai-labs",
  faq: "/faq",
  enroll: "/enroll",
  privacy: "/privacy",
} as const;

export type StaticPath = (typeof paths)[keyof typeof paths];
export type CoursePath = `/courses/${CourseSlug}`;
export type PublicPath = StaticPath | CoursePath;

export function coursePath(slug: CourseSlug): CoursePath {
  return `/courses/${slug}`;
}

/** Address of a page in a language, as visitors see it: `/courses` or `/hi/courses`. */
export function localePath(locale: Locale, path: string): string {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** Link to the enrollment form with the course already chosen. */
export function enrollPath(locale: Locale, slug?: CourseSlug): string {
  const base = localePath(locale, paths.enroll);
  return slug ? `${base}?course=${slug}` : base;
}
