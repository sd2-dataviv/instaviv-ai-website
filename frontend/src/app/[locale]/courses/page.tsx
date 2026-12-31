import { type Metadata } from "next";
import { CourseComparison } from "@/components/courses/course-comparison";
import { CourseGroups } from "@/components/courses/course-groups";
import { ContactPanel } from "@/components/layout/contact-panel";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/ui/section";
import { getContent } from "@/content";
import { localePath, paths } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.courses, content.coursesPage.meta);
}

export default async function CoursesPage() {
  const { locale, content } = await getContent();
  const { common, coursesPage, finder, home } = content;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.nav.courses, path: paths.courses }]}
        title={coursesPage.heading.title}
        text={coursesPage.heading.text}
      >
        <ButtonLink
          href={localePath(locale, paths.finder)}
          variant="secondary"
          size="lg"
          arrow
          className="mt-7"
        >
          {common.nav.findMyCourse}
        </ButtonLink>
      </PageHero>
      <Section>
        <CourseGroups locale={locale} content={content} heading="h2" />
      </Section>
      <Section tone="ivory">
        <SectionHeading {...coursesPage.compare} />
        <CourseComparison locale={locale} content={content} />
      </Section>
      <ContactPanel heading={home.finder} common={common} tone="white">
        <ButtonLink href={localePath(locale, paths.finder)} variant="light" size="lg" arrow>
          {finder.meta.title}
        </ButtonLink>
      </ContactPanel>
    </>
  );
}
