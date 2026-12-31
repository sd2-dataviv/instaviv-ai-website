import { type Metadata } from "next";
import { AssistantExample } from "@/components/assistant/assistant-example";
import { LearningSteps } from "@/components/home/learning-steps";
import { CourseArt } from "@/components/illustrations/course-art";
import { LogoMark } from "@/components/illustrations/logo-mark";
import { ContactPanel } from "@/components/layout/contact-panel";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/ui/section";
import { getContent } from "@/content";
import { site } from "@/content/site";
import { localePath, paths } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.howItWorks, content.howItWorks.meta);
}

export default async function HowItWorksPage() {
  const { locale, content } = await getContent();
  const { common, home, howItWorks } = content;
  const { enrolling, heading, methods } = howItWorks;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.nav.howItWorks, path: paths.howItWorks }]}
        title={heading.title}
        text={heading.text}
      />
      <Section>
        <SectionHeading title={home.learning.title} text={home.learning.text} />
        <LearningSteps steps={home.learning.steps} />
      </Section>
      <Section tone="ivory">
        <SectionHeading {...methods} />
        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {courseSlugs.map((slug, index) => (
            <li
              key={slug}
              className={`flex items-center gap-4 rounded-card border border-sand bg-white p-5 shadow-card lg:col-span-2 ${index === 3 ? "lg:col-start-2" : ""}`}
            >
              <CourseArt course={slug} className="w-24 shrink-0" />
              <div>
                <h3 className="text-heading">{content.courses[slug].name}</h3>
                <p className="mt-1 leading-snug text-muted">{content.courses[slug].method}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      <Section>
        <SectionHeading title={enrolling.title} text={enrolling.text} />
        <ol className="mx-auto mt-12 max-w-3xl">
          {enrolling.steps.map((step, index) => (
            <li key={step.title} className="group flex gap-5">
              <div className="flex flex-col items-center">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-purple font-bold text-white">
                  {index + 1}
                </span>
                <span className="w-0.5 grow bg-lilac-strong group-last:hidden" />
              </div>
              <div className="pb-9">
                <h3 className="pt-1 text-heading">{step.title}</h3>
                <p className="mt-1 text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section tone="lilac">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <SectionHeading {...home.assistant} align="start" />
          <AssistantExample
            content={content.assistant}
            avatar={<LogoMark />}
            contactHref={site.whatsapp}
          />
        </div>
      </Section>
      <ContactPanel heading={home.finder} common={common} tone="white">
        <ButtonLink href={localePath(locale, paths.finder)} variant="light" size="lg" arrow>
          {common.nav.findMyCourse}
        </ButtonLink>
      </ContactPanel>
    </>
  );
}
