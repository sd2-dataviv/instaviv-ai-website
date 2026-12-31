import { CourseArt } from "@/components/illustrations/course-art";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath, paths } from "@/i18n/paths";
import { type CourseSlug, courseSlugs } from "@/lib/courses";
import { CourseFinder, type FinderCourse } from "./course-finder";

/** Gives the finder only the few texts it needs, so the copy of the whole site stays on the server. */
export function FinderBlock({ locale, content }: { locale: Locale; content: Content }) {
  const courses = Object.fromEntries(
    courseSlugs.map((slug) => [
      slug,
      {
        name: content.courses[slug].name,
        recommendation: content.courses[slug].recommendation,
        href: localePath(locale, coursePath(slug)),
        art: <CourseArt course={slug} className="w-full" />,
      },
    ]),
  ) as Record<CourseSlug, FinderCourse>;

  return (
    <CourseFinder
      content={content.finder}
      courses={courses}
      compareHref={localePath(locale, paths.youngAdults)}
      allHref={localePath(locale, paths.courses)}
    />
  );
}
