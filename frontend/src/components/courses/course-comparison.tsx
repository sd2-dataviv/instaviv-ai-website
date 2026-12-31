import { CourseArt } from "@/components/illustrations/course-art";
import { ButtonLink } from "@/components/ui/button";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";
import { fill } from "@/lib/text";

/** One row per course: a table on a wide screen, a stack of cards on a phone. */
export function CourseComparison({ locale, content }: { locale: Locale; content: Content }) {
  const { coursePage, coursesPage } = content;
  return (
    <ul className="mt-12 grid gap-4">
      {courseSlugs.map((slug) => {
        const course = content.courses[slug];
        return (
          <li
            key={slug}
            className="grid gap-6 rounded-card border border-sand bg-white p-5 shadow-card lg:grid-cols-[17rem_1fr_1.4fr] lg:items-center lg:gap-x-8 lg:p-6 xl:grid-cols-[18.5rem_1fr_1.25fr_15.5rem]"
          >
            <div className="flex items-center gap-4">
              <CourseArt course={slug} className="w-24 shrink-0" />
              <div>
                <h3 className="text-heading">{course.name}</h3>
                <p className="text-sm leading-snug font-semibold text-teal-strong">
                  {course.audience}
                </p>
              </div>
            </div>
            <dl className="grid gap-4 lg:col-span-2 lg:grid-cols-subgrid">
              <div>
                <dt className="text-sm font-semibold text-muted">{coursePage.prerequisites}</dt>
                <dd>{course.prerequisites}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-muted">{coursesPage.topics}</dt>
                <dd>{course.outline.map(({ title }) => title).join(" · ")}</dd>
              </div>
            </dl>
            <ButtonLink
              href={localePath(locale, coursePath(slug))}
              variant="secondary"
              arrow
              className="justify-self-start lg:col-start-2 xl:col-start-4 xl:justify-self-stretch"
            >
              {fill(coursesPage.view, { course: course.name })}
            </ButtonLink>
          </li>
        );
      })}
    </ul>
  );
}
