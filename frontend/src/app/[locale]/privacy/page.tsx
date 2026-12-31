import { type Metadata } from "next";
import { ContactLinks } from "@/components/layout/contact-links";
import { PageHero } from "@/components/layout/page-hero";
import { CheckList } from "@/components/ui/check-list";
import { Container } from "@/components/ui/section";
import { getContent } from "@/content";
import { privacyUpdated } from "@/content/site";
import { paths } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";
import { fill, formatDate } from "@/lib/text";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, paths.privacy, content.privacy.meta);
}

export default async function PrivacyPage() {
  const { locale, content } = await getContent();
  const { common, privacy } = content;
  return (
    <>
      <PageHero
        locale={locale}
        common={common}
        trail={[{ label: common.footer.privacy, path: paths.privacy }]}
        title={privacy.heading.title}
        text={privacy.heading.text}
      />
      <Container className="py-14 lg:py-20">
        <div className="mx-auto grid max-w-3xl gap-10">
          <p className="text-muted">
            {fill(privacy.updated, { date: formatDate(privacyUpdated, locale) })}
          </p>
          {privacy.sections.map(({ title, paragraphs, points }) => (
            <section key={title}>
              <h2 className="text-heading">{title}</h2>
              {paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3">
                  {paragraph}
                </p>
              ))}
              {points && (
                <div className="mt-4">
                  <CheckList items={points} />
                </div>
              )}
            </section>
          ))}
          <section className="rounded-card bg-ivory p-6">
            <h2 className="text-heading">{privacy.contact}</h2>
            <ContactLinks labels={common.contact} className="mt-2 text-teal-strong" />
          </section>
        </div>
      </Container>
    </>
  );
}
