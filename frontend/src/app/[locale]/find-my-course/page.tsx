import { type Metadata } from "next";
import { FinderBlock } from "@/components/finder/finder-block";
import { ContactLinks } from "@/components/layout/contact-links";
import { PageHero } from "@/components/layout/page-hero";
import { Container } from "@/components/ui/section";
import { getContent } from "@/content";
import { paths } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.finder, content.finder.meta);
}

export default async function FinderPage() {
  const { locale, content } = await getContent();
  const { common, finder, home } = content;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.nav.findMyCourse, path: paths.finder }]}
        title={finder.heading.title}
        text={finder.heading.text}
        className="lg:pb-24"
      />
      <Container className="-mt-6 pb-16 lg:-mt-12 lg:pb-24">
        <FinderBlock locale={locale} content={content} />
        <div className="mt-10 text-center">
          <p className="font-semibold">{home.enroll.talk}</p>
          <ContactLinks labels={common.contact} className="mt-1 justify-center text-teal-strong" />
        </div>
      </Container>
    </>
  );
}
