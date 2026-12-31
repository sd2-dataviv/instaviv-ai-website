import { type Metadata } from "next";
import { AssistantExample } from "@/components/assistant/assistant-example";
import { LevelComparison } from "@/components/courses/level-comparison";
import { LogoMark } from "@/components/illustrations/logo-mark";
import { ContactPanel } from "@/components/layout/contact-panel";
import { PageHero } from "@/components/layout/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/ui/section";
import { getContent } from "@/content";
import { site } from "@/content/site";
import { localePath, paths } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.youngAdults, content.youngAdults.meta);
}

export default async function YoungAdultsPage() {
  const { locale, content } = await getContent();
  const { common, home, youngAdults } = content;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[
          { label: common.nav.courses, path: paths.courses },
          { label: common.audiences["young-adults"], path: paths.youngAdults },
        ]}
        title={youngAdults.heading.title}
        text={youngAdults.heading.text}
        tone="lilac"
      />
      <Section>
        <SectionHeading {...youngAdults.compare} />
        <LevelComparison locale={locale} content={content} />
      </Section>
      <Section tone="lilac">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <SectionHeading {...youngAdults.shared} align="start" />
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
