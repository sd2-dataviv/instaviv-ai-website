import { type Metadata } from "next";
import { ActivityLinks } from "@/components/activities/activity-links";
import { ApplesActivity } from "@/components/activities/apples-activity";
import { AssistantExample } from "@/components/assistant/assistant-example";
import { CourseGroups } from "@/components/courses/course-groups";
import { FaqList } from "@/components/faq/faq-list";
import { FinderBlock } from "@/components/finder/finder-block";
import { Benefits } from "@/components/home/benefits";
import { EnrollSection } from "@/components/home/enroll-section";
import { Hero } from "@/components/home/hero";
import { LanguageSection } from "@/components/home/language-section";
import { LearningSteps } from "@/components/home/learning-steps";
import { Testimonials } from "@/components/home/testimonials";
import { LabArt } from "@/components/illustrations/lab-art";
import { LogoMark } from "@/components/illustrations/logo-mark";
import { ButtonLink } from "@/components/ui/button";
import { JsonLd } from "@/components/ui/json-ld";
import { Section, SectionHeading } from "@/components/ui/section";
import { getContent } from "@/content";
import { testimonials } from "@/content/evidence";
import { site } from "@/content/site";
import { localePath, paths } from "@/i18n/paths";
import { env } from "@/lib/env";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.home, content.home.meta);
}

/** Sections in the order of the proposal, section 6. */
export default async function HomePage() {
  const { locale, content } = await getContent();
  const { home } = content;
  const to = (path: string) => localePath(locale, path);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "EducationalOrganization",
          name: site.name,
          url: env.siteUrl,
          logo: `${env.siteUrl}/icon.svg`,
          email: site.email.display,
          telephone: site.phone.display,
          parentOrganization: { "@type": "Organization", name: site.parent },
          sameAs: site.social.map(({ href }) => href),
        }}
      />
      <Hero locale={locale} content={content} />
      <Section id="courses">
        <SectionHeading {...home.courses} />
        <div className="mt-12">
          <CourseGroups locale={locale} content={content} heading="h3" />
        </div>
        <Benefits content={home.benefits} />
      </Section>
      <Section tone="ivory">
        <SectionHeading {...home.finder} />
        <div className="mt-12">
          <FinderBlock locale={locale} content={content} />
        </div>
      </Section>
      <Section>
        <SectionHeading title={home.learning.title} text={home.learning.text} />
        <LearningSteps steps={home.learning.steps} />
        <div className="mt-10 text-center">
          <ButtonLink href={to(paths.howItWorks)} variant="quiet" arrow>
            {home.learning.link}
          </ButtonLink>
        </div>
      </Section>
      <Section tone="ivory">
        <LanguageSection content={home.language} />
      </Section>
      <Section tone="lilac">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <SectionHeading {...home.assistant} align="start" />
            <ButtonLink
              href={to(paths.youngAdults)}
              variant="secondary"
              size="lg"
              arrow
              className="mt-8"
            >
              {content.finder.compareLevels}
            </ButtonLink>
          </div>
          <AssistantExample
            content={content.assistant}
            avatar={<LogoMark />}
            contactHref={site.whatsapp}
          />
        </div>
      </Section>
      <Section>
        <SectionHeading title={home.action.title} text={home.action.text} />
        <div className="mt-12">
          <ApplesActivity content={content.activities.apples} />
        </div>
        <p className="mt-8 mb-2 text-center font-semibold">{home.action.more}</p>
        <ActivityLinks locale={locale} content={content} except="ai-beginner" />
      </Section>
      <Section tone="ivory">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <LabArt className="mx-auto w-full max-w-md lg:max-w-none" />
          <div>
            <SectionHeading title={home.labs.title} text={home.labs.text} align="start" />
            <ButtonLink
              href={to(paths.aiLabs)}
              variant="secondary"
              size="lg"
              arrow
              className="mt-8"
            >
              {home.labs.link}
            </ButtonLink>
          </div>
        </div>
      </Section>
      <Testimonials locale={locale} heading={home.testimonials} testimonials={testimonials} />
      <Section id="faq">
        <SectionHeading title={home.faq.title} text={home.faq.text} />
        <div className="mx-auto mt-12 max-w-4xl">
          <FaqList items={content.faq.items.slice(0, 6)} content={content} />
        </div>
        <div className="mt-8 text-center">
          <ButtonLink href={to(paths.faq)} variant="quiet" arrow>
            {home.faq.link}
          </ButtonLink>
        </div>
      </Section>
      <EnrollSection locale={locale} content={content} />
    </>
  );
}
