import Link from "next/link";
import { CourseArt } from "@/components/illustrations/course-art";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { type Audience, courseAudience, type CourseSlug, courseSlugs } from "@/lib/courses";
import { cx } from "@/lib/cx";

const audiences: readonly Audience[] = ["kids", "young-adults", "adults"];

function CourseLink({
  slug,
  locale,
  content,
}: {
  slug: CourseSlug;
  locale: Locale;
  content: Content;
}) {
  const course = content.courses[slug];
  return (
    <Link
      href={localePath(locale, coursePath(slug))}
      className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-lilac/60"
    >
      <CourseArt course={slug} className="w-20 shrink-0" />
      <span>
        <span className="block leading-tight font-bold">{course.name}</span>
        <span className="mt-1 block text-sm leading-snug text-muted">{course.audience}</span>
      </span>
    </Link>
  );
}

/** The five courses, grouped by who is learning. Used in both menus. */
export function CourseLinks({
  locale,
  content,
  columns = false,
}: {
  locale: Locale;
  content: Content;
  columns?: boolean;
}) {
  return (
    <div className={cx("grid gap-5", columns && "grid-cols-3")}>
      {audiences.map((audience) => (
        <div key={audience}>
          <p className="px-2 text-sm font-bold text-teal-strong">
            {content.common.audiences[audience]}
          </p>
          <ul className="mt-1">
            {courseSlugs
              .filter((slug) => courseAudience[slug] === audience)
              .map((slug) => (
                <li key={slug}>
                  <CourseLink slug={slug} locale={locale} content={content} />
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
