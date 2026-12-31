import Link from "next/link";
import { CourseArt } from "@/components/illustrations/course-art";
import { ContactLinks } from "@/components/layout/contact-links";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Container } from "@/components/ui/section";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { enrollPath, localePath, paths } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";

/** Keeps the id `signup`, because older links point to `/#signup`. */
export function EnrollSection({ locale, content }: { locale: Locale; content: Content }) {
  const { enroll } = content.home;
  const { nav, contact } = content.common;
  return (
    <section id="signup" className="bg-ivory py-16 sm:py-20 lg:py-24">
      <Container>
        <div className="rounded-[2rem] bg-purple-strong px-5 py-12 text-white sm:px-10 lg:px-14">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-title">{enroll.title}</h2>
            <p className="mt-4 text-lead text-lilac">{enroll.text}</p>
          </div>
          <h3 className="sr-only">{enroll.choose}</h3>
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {courseSlugs.map((slug) => (
              <li key={slug}>
                <Link
                  href={enrollPath(locale, slug)}
                  className="group flex h-full items-center gap-3 rounded-2xl bg-white p-3 font-bold text-charcoal transition-colors hover:bg-lilac lg:flex-col lg:p-4 lg:text-center"
                >
                  <CourseArt course={slug} className="w-20 shrink-0 lg:w-full" />
                  <span className="grow">{content.courses[slug].name}</span>
                  <Icon name="chevron-right" className="size-5 shrink-0 text-purple lg:hidden" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
            <span>{nav.notSure}</span>
            <ButtonLink href={localePath(locale, paths.finder)} variant="light" arrow>
              {nav.findMyCourse}
            </ButtonLink>
          </div>
          <div className="mt-8 border-t border-white/20 pt-6 text-center">
            <p className="font-semibold">{enroll.talk}</p>
            <ContactLinks labels={contact} className="mt-1 justify-center" />
          </div>
        </div>
      </Container>
    </section>
  );
}
