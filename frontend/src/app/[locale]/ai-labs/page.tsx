import { type Metadata } from "next";
import { ActivityLinks } from "@/components/activities/activity-links";
import { LabArt } from "@/components/illustrations/lab-art";
import { LabPhotos } from "@/components/labs/lab-photos";
import { ContactPanel } from "@/components/layout/contact-panel";
import { PageHero } from "@/components/layout/page-hero";
import { CheckList } from "@/components/ui/check-list";
import { Section, SectionHeading } from "@/components/ui/section";
import { getContent } from "@/content";
import { labPhotos } from "@/content/evidence";
import { paths } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.aiLabs, content.labs.meta);
}

export default async function LabsPage() {
  const { locale, content } = await getContent();
  const { common, labs } = content;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.nav.aiLabs, path: paths.aiLabs }]}
        title={labs.heading.title}
        text={labs.heading.text}
        tone="mint"
        art={<LabArt className="mx-auto w-full max-w-md" />}
      />
      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <SectionHeading title={labs.about.title} text={labs.about.text} align="start" />
          <div className="rounded-card bg-ivory p-6 text-lead font-semibold sm:p-8">
            <CheckList items={labs.about.points} />
          </div>
        </div>
      </Section>
      <LabPhotos
        locale={locale}
        heading={labs.photos}
        fallback={labs.noPhotos}
        photos={labPhotos}
      />
      <Section>
        <SectionHeading {...labs.activities} />
        <div className="mt-8">
          <ActivityLinks locale={locale} content={content} />
        </div>
      </Section>
      <ContactPanel heading={labs.institutions} common={common} />
    </>
  );
}
