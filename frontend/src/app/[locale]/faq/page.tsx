import { type Metadata } from "next";
import { FaqList } from "@/components/faq/faq-list";
import { ContactPanel } from "@/components/layout/contact-panel";
import { PageHero } from "@/components/layout/page-hero";
import { Section } from "@/components/ui/section";
import { getContent } from "@/content";
import { paths } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.faq, content.faq.meta);
}

export default async function FaqPage() {
  const { locale, content } = await getContent();
  const { common, faq } = content;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.nav.faq, path: paths.faq }]}
        title={faq.heading.title}
        text={faq.heading.text}
      />
      <Section>
        <div className="mx-auto max-w-4xl">
          <FaqList items={faq.items} content={content} />
        </div>
      </Section>
      <ContactPanel heading={{ title: content.home.enroll.talk, text: faq.more }} common={common} />
    </>
  );
}
