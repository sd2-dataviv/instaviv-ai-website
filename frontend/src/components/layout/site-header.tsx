import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { enrollPath, localePath, paths } from "@/i18n/paths";
import { CourseLinks } from "./course-links";
import { CoursesMenu } from "./courses-menu";
import { LanguageSwitch } from "./language-switch";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";

export function SiteHeader({ locale, content }: { locale: Locale; content: Content }) {
  const { nav } = content.common;
  const to = (path: string) => localePath(locale, path);
  const pages = [
    { path: paths.howItWorks, label: nav.howItWorks },
    { path: paths.aiLabs, label: nav.aiLabs },
    { path: paths.faq, label: nav.faq },
  ];
  const courseMenuFooter = (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-mint px-5 py-3">
      <span className="font-semibold">{nav.notSure}</span>
      <NavLink href={to(paths.finder)} path={paths.finder} className="text-teal-strong underline">
        {nav.findMyCourse}
      </NavLink>
      <NavLink
        href={to(paths.courses)}
        path={paths.courses}
        className="text-teal-strong underline lg:ml-auto"
      >
        {nav.allCourses}
      </NavLink>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-sand bg-white/95 backdrop-blur-sm">
      <Container className="relative flex h-16 items-center gap-3 lg:h-[4.75rem] lg:gap-8">
        <Logo href={to(paths.home)} />
        <nav aria-label={nav.label} className="mx-auto hidden items-center gap-8 lg:flex">
          <CoursesMenu label={nav.courses}>
            <CourseLinks locale={locale} content={content} columns />
            {courseMenuFooter}
          </CoursesMenu>
          {pages.map(({ path, label }) => (
            <NavLink key={path} href={to(path)} path={path}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0">
          <LanguageSwitch current={locale} label={nav.language} />
          <div className="hidden lg:block">
            <ButtonLink href={to(paths.courses)}>{nav.exploreCourses}</ButtonLink>
          </div>
          <MobileMenu
            label={nav.menu}
            openLabel={nav.openMenu}
            closeLabel={nav.closeMenu}
            header={<Logo href={to(paths.home)} />}
          >
            <div className="grid gap-3">
              <ButtonLink href={to(paths.finder)} variant="secondary" size="lg" arrow>
                {nav.findMyCourse}
              </ButtonLink>
              <ButtonLink href={enrollPath(locale)} size="lg">
                {nav.enroll}
              </ButtonLink>
            </div>
            <nav aria-label={nav.label} className="mt-8">
              <CourseLinks locale={locale} content={content} />
              <ul className="mt-5 border-t border-sand pt-3">
                {[{ path: paths.courses, label: nav.allCourses }, ...pages].map((page) => (
                  <li key={page.path}>
                    <NavLink href={to(page.path)} path={page.path} className="w-full px-2 text-lg">
                      {page.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </MobileMenu>
        </div>
      </Container>
    </header>
  );
}
