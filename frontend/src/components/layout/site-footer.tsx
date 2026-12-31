import Link from "next/link";
import { type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Container } from "@/components/ui/section";
import { site } from "@/content/site";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { coursePath, enrollPath, localePath, paths } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";
import { fill } from "@/lib/text";
import { ContactLinks } from "./contact-links";
import { Logo } from "./logo";

/** Year of the last content change. A fixed value, because the pages are built once. */
const copyrightYear = 2026;

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-bold text-mint-strong">{title}</h2>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function SiteFooter({ locale, content }: { locale: Locale; content: Content }) {
  const { common, courses } = content;
  const to = (path: string) => localePath(locale, path);
  const learn = [
    { href: to(paths.finder), label: common.nav.findMyCourse },
    { href: to(paths.howItWorks), label: common.nav.howItWorks },
    { href: to(paths.aiLabs), label: common.nav.aiLabs },
    { href: to(paths.faq), label: common.nav.faq },
    { href: enrollPath(locale), label: common.nav.enroll },
    { href: to(paths.privacy), label: common.footer.privacy },
  ];
  const link = "inline-flex min-h-11 min-w-11 items-center underline-offset-4 hover:underline";

  return (
    <footer className="bg-purple-deep text-white">
      <Container className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo href={to(paths.home)} light />
          <p className="mt-4 max-w-sm text-lilac">{common.footer.about}</p>
          <p className="mt-4 font-semibold">{common.backedBy}</p>
        </div>
        <Column title={common.footer.courses}>
          <ul>
            {courseSlugs.map((slug) => (
              <li key={slug}>
                <Link href={to(coursePath(slug))} className={link}>
                  {courses[slug].name}
                </Link>
              </li>
            ))}
          </ul>
        </Column>
        <Column title={common.footer.learn}>
          <ul>
            {learn.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </Column>
        <Column title={common.footer.contact}>
          <ContactLinks labels={common.contact} className="flex-col" />
          <h3 className="mt-6 font-bold text-mint-strong">{common.footer.follow}</h3>
          <ul className="mt-2 flex gap-2">
            {site.social.map(({ name, href }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex size-11 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
                >
                  <Icon name={name} />
                  <span className="sr-only">{name}</span>
                </a>
              </li>
            ))}
          </ul>
        </Column>
      </Container>
      <Container>
        <p className="border-t border-white/15 py-5 text-sm text-lilac">
          {fill(common.footer.rights, {
            year: copyrightYear,
            parent: site.parent,
            legalName: site.legalName,
          })}
        </p>
      </Container>
    </footer>
  );
}
