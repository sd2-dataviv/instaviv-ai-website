import { type ReactNode } from "react";
import { FaqList } from "@/components/faq/faq-list";
import { CourseArt } from "@/components/illustrations/course-art";
import { ContactPanel } from "@/components/layout/contact-panel";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { CheckList } from "@/components/ui/check-list";
import { JsonLd } from "@/components/ui/json-ld";
import { Container, Section, SectionHeading } from "@/components/ui/section";
import { getContent } from "@/content";
import { courseFacts } from "@/content/facts";
import { site } from "@/content/site";
import { coursePath, enrollPath, localePath, paths } from "@/i18n/paths";
import { type Audience, courseAudience, type CourseSlug } from "@/lib/courses";
import { env } from "@/lib/env";
import { fill } from "@/lib/text";
import { CourseFacts } from "./course-facts";
import { CourseOutline } from "./course-outline";
import { LevelLinks } from "./level-links";

const tones: Record<Audience, "ivory" | "lilac" | "mint"> = {
  kids: "ivory",
  "young-adults": "lilac",
  adults: "mint",
};

/** Everything a visitor should know before leaving contact details (proposal, sections 2 and 8). */
export async function CoursePage({ slug, activity }: { slug: CourseSlug; activity: ReactNode }) {
  const { locale, content } = await getContent();
  const { common, coursePage: labels } = content;
  const course = content.courses[slug];
  const audience = courseAudience[slug];
  const name = { course: course.name };
  const enroll = enrollPath(locale, slug);
  const enrollLabel = fill(labels.enrollIn, name);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: course.name,
          description: course.summary,
          url: `${env.siteUrl}${localePath(locale, coursePath(slug))}`,
          provider: { "@type": "EducationalOrganization", name: site.name, url: env.siteUrl },
        }}
      />
      <PageHero
        locale={locale}
        common={common}
        trail={[
          { label: common.nav.courses, path: paths.courses },
          ...(audience === "young-adults"
            ? [{ label: common.audiences[audience], path: paths.youngAdults }]
            : []),
          { label: course.name, path: coursePath(slug) },
        ]}
        eyebrow={course.audience}
        title={course.name}
        text={course.summary}
        tone={tones[audience]}
        art={<CourseArt course={slug} className="mx-auto w-full max-w-sm lg:max-w-lg" />}
        className="pb-24 lg:pb-32"
      >
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href={enroll} size="lg" arrow>
            {enrollLabel}
          </ButtonLink>
          <ButtonLink href="#activity" size="lg" variant="secondary">
            {labels.tryActivity}
          </ButtonLink>
        </div>
      </PageHero>
      <Container className="relative -mt-14 lg:-mt-20">
        <CourseFacts
          slug={slug}
          common={common}
          labels={labels}
          prerequisites={course.prerequisites}
          method={course.method}
        />
      </Container>
      {/* The bar at the end of this block sticks only inside it, so it never shows next to the
          enroll button at the top of the page. */}
      <div>
        <Section>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-card bg-ivory p-6 sm:p-8">
              <h2 className="mb-5 text-heading">{labels.forWhom}</h2>
              <CheckList items={course.forWhom} />
            </div>
            <div className="rounded-card bg-ivory p-6 sm:p-8">
              <h2 className="mb-1 text-heading">{labels.goals}</h2>
              <p className="mb-5 text-muted">{labels.goalsIntro}</p>
              <CheckList items={course.goals} />
            </div>
          </div>
        </Section>
        <Section tone="ivory">
          <SectionHeading title={labels.outline} />
          <CourseOutline
            topics={course.outline}
            note={courseFacts[slug].outlineApproved ? undefined : labels.outlineNote}
          />
        </Section>
        <Section id="activity">
          <SectionHeading title={labels.activity} text={labels.activityText} />
          <div className="mt-12">{activity}</div>
        </Section>
        <Section tone="ivory">
          <SectionHeading title={labels.faq} />
          <div className="mx-auto mt-12 max-w-4xl">
            <FaqList items={course.faq} content={content} />
          </div>
        </Section>
        {audience === "young-adults" && (
          <Section>
            <SectionHeading title={labels.levels} />
            <LevelLinks locale={locale} content={content} current={slug} />
            <div className="mt-6 text-center">
              <ButtonLink href={localePath(locale, paths.youngAdults)} variant="quiet" arrow>
                {content.finder.compareLevels}
              </ButtonLink>
            </div>
          </Section>
        )}
        <ContactPanel
          heading={{ title: fill(labels.closing.title, name), text: labels.closing.text }}
          common={common}
          tone={audience === "young-adults" ? "ivory" : "white"}
        >
          <ButtonLink href={enroll} variant="light" size="lg" arrow>
            {enrollLabel}
          </ButtonLink>
        </ContactPanel>
        {/* On a phone the way to enroll stays in reach on the whole page. */}
        <div className="sticky bottom-0 z-30 border-t border-sand bg-white/95 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm lg:hidden">
          <ButtonLink href={enroll} size="lg" className="w-full">
            {enrollLabel}
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
