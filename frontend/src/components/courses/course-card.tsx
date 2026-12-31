import Link from "next/link";
import { CourseArt } from "@/components/illustrations/course-art";
import { Icon } from "@/components/ui/icon";
import { type CourseContent } from "@/content/types";
import { type CourseSlug } from "@/lib/courses";
import { cx } from "@/lib/cx";

/**
 * The whole card is one link. It looks at its own width, not at the screen: with little room it is
 * a tall card with a button, with more room a row with the picture beside the text.
 */
export function CourseCard({
  slug,
  course,
  href,
  heading: Name,
  level = false,
}: {
  slug: CourseSlug;
  course: CourseContent;
  href: string;
  heading: "h3" | "h4";
  /** Inside the young-adults group the short name is enough. */
  level?: boolean;
}) {
  return (
    <div className="@container h-full">
      <article
        className={cx(
          "group relative flex h-full flex-col rounded-card border border-sand bg-white p-4 text-center shadow-card",
          "transition duration-300 ease-soft hover:-translate-y-1 hover:shadow-lift",
          "@2xs:flex-row @2xs:gap-4 @2xs:text-left @lg:gap-8 @lg:px-8",
        )}
      >
        <CourseArt
          course={slug}
          className="w-full max-w-56 self-center transition-transform duration-500 ease-soft group-hover:scale-105 @2xs:w-28 @2xs:shrink-0 @sm:w-36 @lg:w-48"
        />
        <div className="mt-3 flex grow flex-col @2xs:mt-0">
          <Name className="text-heading">{level ? course.shortName : course.name}</Name>
          <p className="mt-0.5 text-sm leading-snug font-semibold text-teal-strong">
            {course.audience}
          </p>
          <p className="mt-2 mb-4 leading-snug">{course.tagline}</p>
          <Link
            href={href}
            className={cx(
              "mt-auto flex min-h-11 items-center justify-center rounded-control bg-purple px-2 py-2 text-[0.9375rem] leading-tight font-bold text-white",
              "transition-colors group-hover:bg-purple-strong after:absolute after:inset-0 after:rounded-card",
              "focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-teal",
              "@2xs:justify-start @2xs:gap-1.5 @2xs:bg-transparent @2xs:px-0 @2xs:text-base @2xs:text-purple @2xs:group-hover:bg-transparent",
            )}
          >
            {course.cardAction}
            <span className="sr-only">: {course.name}</span>
            <Icon name="arrow-right" className="hidden size-5 shrink-0 @2xs:block" />
          </Link>
        </div>
      </article>
    </div>
  );
}
