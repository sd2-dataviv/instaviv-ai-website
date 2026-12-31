import { type Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { type EnrollCourse } from "@/components/enroll/course-chooser";
import { CourseSummary } from "@/components/enroll/course-summary";
import { Enrollment } from "@/components/enroll/enrollment";
import { CourseArt } from "@/components/illustrations/course-art";
import { ContactLinks } from "@/components/layout/contact-links";
import { PageHero } from "@/components/layout/page-hero";
import { Container } from "@/components/ui/section";
import { getContent } from "@/content";
import { coursePath, localePath, paths } from "@/i18n/paths";
import { type CourseSlug, courseSlugs } from "@/lib/courses";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.enroll, content.enroll.meta);
}

export default async function EnrollPage() {
  const { locale, content } = await getContent();
  const { common, enroll } = content;
  const contacts = <ContactLinks labels={common.contact} className="text-teal-strong" />;
  const courses = Object.fromEntries(
    courseSlugs.map((slug) => [
      slug,
      {
        name: content.courses[slug].name,
        audience: content.courses[slug].audience,
        art: <CourseArt course={slug} className="w-full" />,
        summary: <CourseSummary locale={locale} content={content} slug={slug} />,
        activityHref: `${localePath(locale, coursePath(slug))}#activity`,
      },
    ]),
  ) as Record<CourseSlug, EnrollCourse>;

  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.nav.enroll, path: paths.enroll }]}
        title={enroll.heading.title}
        text={enroll.heading.text}
        className="pb-8 lg:pb-10"
      />
      <Container className="py-10 lg:py-14">
        <Suspense fallback={<Placeholder text={enroll.form.loading} contacts={contacts} />}>
          <Enrollment
            content={enroll}
            courses={courses}
            finder={{ label: common.nav.findMyCourse, href: localePath(locale, paths.finder) }}
            privacyHref={localePath(locale, paths.privacy)}
            contacts={contacts}
          />
        </Suspense>
      </Container>
    </>
  );
}

/**
 * The course is known only in the browser, so the prerendered page keeps its place free. Whoever
 * still sees this after a moment has a slow connection, or a browser that cannot load the form.
 */
function Placeholder({ text, contacts }: { text: string; contacts: ReactNode }) {
  return (
    <div className="grid min-h-[50rem] gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
      <div className="rounded-card bg-ivory p-5 sm:p-8">
        <div className="animate-late">
          <p className="font-semibold">{text}</p>
          {contacts}
        </div>
      </div>
      <div className="rounded-card bg-ivory motion-safe:animate-pulse" />
    </div>
  );
}
