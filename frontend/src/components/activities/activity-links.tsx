import Link from "next/link";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { type CourseSlug, courseSlugs } from "@/lib/courses";

/** Links to the activity on each course page. */
export function ActivityLinks({
  locale,
  content,
  except,
}: {
  locale: Locale;
  content: Content;
  except?: CourseSlug;
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1">
      {courseSlugs
        .filter((slug) => slug !== except)
        .map((slug) => (
          <li key={slug}>
            <Link
              href={`${localePath(locale, coursePath(slug))}#activity`}
              className="inline-flex min-h-11 items-center font-bold text-purple underline underline-offset-4"
            >
              {content.courses[slug].name}
            </Link>
          </li>
        ))}
    </ul>
  );
}
