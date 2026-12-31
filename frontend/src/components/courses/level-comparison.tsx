import { CourseArt } from "@/components/illustrations/course-art";
import { ButtonLink } from "@/components/ui/button";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, localePath } from "@/i18n/paths";
import { youngAdultCourses } from "@/lib/courses";
import { fill } from "@/lib/text";

/** The three young-adult levels side by side: where to start, what it covers, what you build. */
export function LevelComparison({ locale, content }: { locale: Locale; content: Content }) {
  const { rows, startHere, projects } = content.youngAdults;
  return (
    <ul className="mt-12 grid gap-5 lg:grid-cols-3">
      {youngAdultCourses.map((slug) => {
        const course = content.courses[slug];
        const facts = [
          { label: rows.start, value: `… ${startHere[slug]}` },
          { label: rows.topics, value: course.outline.map(({ title }) => title).join(" · ") },
          { label: rows.projects, value: projects[slug] },
        ];
        return (
          <li
            key={slug}
            className="flex flex-col rounded-card border border-sand bg-white p-6 shadow-card"
          >
            <CourseArt course={slug} className="mx-auto w-52" />
            <h3 className="mt-3 text-center text-title">{course.shortName}</h3>
            <p className="mt-1 text-center font-semibold text-teal-strong">{course.tagline}</p>
            <dl className="mt-6 mb-6 grid gap-4">
              {facts.map(({ label, value }) => (
                <div key={label} className="border-t border-sand pt-4">
                  <dt className="text-sm font-semibold text-muted">{label}</dt>
                  <dd className="mt-0.5">{value}</dd>
                </div>
              ))}
            </dl>
            <ButtonLink href={localePath(locale, coursePath(slug))} className="mt-auto" arrow>
              {fill(content.coursesPage.view, { course: course.name })}
            </ButtonLink>
          </li>
        );
      })}
    </ul>
  );
}
