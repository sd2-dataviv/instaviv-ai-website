import Link from "next/link";
import { FactValue } from "@/components/courses/fact-value";
import { ContactLinks } from "@/components/layout/contact-links";
import { courseFacts } from "@/content/facts";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { type CourseSlug } from "@/lib/courses";
import { factText, mustKnowFacts } from "@/lib/facts";
import { fill } from "@/lib/text";

/** Fee, suitability and topics: what a visitor needs before leaving contact details. */
export function CourseSummary({
  locale,
  content,
  slug,
}: {
  locale: Locale;
  content: Content;
  slug: CourseSlug;
}) {
  const { common, coursePage, enroll } = content;
  const course = content.courses[slug];
  const hasOpenFacts = mustKnowFacts.some(
    (fact) => factText(fact, courseFacts[slug], common) === null,
  );

  return (
    <>
      <p className="mt-4 text-lead text-muted">{course.summary}</p>
      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-ivory p-5 sm:grid-cols-3">
        {mustKnowFacts.map((fact) => (
          <div key={fact}>
            <dt className="text-sm font-semibold text-muted">{common.facts.labels[fact]}</dt>
            <dd>
              <FactValue course={slug} fact={fact} common={common} />
            </dd>
          </div>
        ))}
        <div className="col-span-full">
          <dt className="text-sm font-semibold text-muted">{coursePage.prerequisites}</dt>
          <dd className="font-bold">{course.prerequisites}</dd>
        </div>
      </dl>
      {hasOpenFacts && (
        <div className="mt-4">
          <p className="text-sm text-muted">{common.facts.askNote}</p>
          <ContactLinks labels={common.contact} className="text-teal-strong" />
        </div>
      )}
      <h3 className="mt-6 text-lead font-bold">{enroll.topics}</h3>
      <ol className="mt-2 grid list-decimal gap-1 pl-6 marker:font-bold marker:text-purple">
        {course.outline.map(({ title }) => (
          <li key={title}>{title}</li>
        ))}
      </ol>
      {!courseFacts[slug].outlineApproved && (
        <p className="mt-2 text-sm text-muted">{coursePage.outlineNote}</p>
      )}
      <Link
        href={localePath(locale, coursePath(slug))}
        className="mt-2 inline-flex min-h-11 items-center font-semibold text-purple underline underline-offset-4"
      >
        {fill(enroll.courseLink, { course: course.name })}
      </Link>
    </>
  );
}
