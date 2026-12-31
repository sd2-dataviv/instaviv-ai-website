import Link from "next/link";
import { CourseArt } from "@/components/illustrations/course-art";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { type CourseSlug, youngAdultCourses } from "@/lib/courses";
import { cx } from "@/lib/cx";

/** The three young-adult courses side by side, with the current one marked. */
export function LevelLinks({
  locale,
  content,
  current,
}: {
  locale: Locale;
  content: Content;
  current: CourseSlug;
}) {
  return (
    <ul className="mt-10 grid gap-3 md:grid-cols-3 md:gap-4">
      {youngAdultCourses.map((slug) => {
        const isCurrent = slug === current;
        const course = content.courses[slug];
        return (
          <li key={slug}>
            <Link
              href={localePath(locale, coursePath(slug))}
              aria-current={isCurrent ? "page" : undefined}
              className={cx(
                "flex h-full items-center gap-4 rounded-card border-2 bg-white p-4 transition-colors",
                isCurrent ? "border-purple" : "border-sand hover:border-lilac-strong",
              )}
            >
              <CourseArt course={slug} className="w-24 shrink-0" />
              <span>
                <span className="block text-heading">{course.shortName}</span>
                <span className="block leading-snug text-muted">
                  {isCurrent ? content.coursePage.thisLevel : course.audience}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
