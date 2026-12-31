import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { JsonLd } from "@/components/ui/json-ld";
import { type CommonContent } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { localePath, paths, type PublicPath } from "@/i18n/paths";
import { cx } from "@/lib/cx";
import { env } from "@/lib/env";

export interface Crumb {
  readonly label: string;
  readonly path: PublicPath;
}

/** From the home page to the current page, which is the last entry. Search engines get it as data. */
export function Breadcrumbs({
  locale,
  common,
  trail,
}: {
  locale: Locale;
  common: CommonContent;
  trail: readonly Crumb[];
}) {
  const crumbs = [{ label: common.breadcrumbs.home, path: paths.home }, ...trail];
  return (
    <nav aria-label={common.breadcrumbs.label}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: crumbs.map(({ label, path }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: label,
            item: `${env.siteUrl}${localePath(locale, path)}`,
          })),
        }}
      />
      <ol className="flex flex-wrap items-center gap-x-1.5 text-sm font-semibold text-muted">
        {crumbs.map(({ label, path }, index) => {
          const current = index === crumbs.length - 1;
          return (
            <li key={path} className="flex items-center gap-1.5">
              {index > 0 && <Icon name="chevron-right" className="size-4" />}
              <Link
                href={localePath(locale, path)}
                aria-current={current ? "page" : undefined}
                // Wider than the words, because some are too short to tap: "होम", "FAQ".
                className={cx(
                  "-mx-3 inline-flex min-h-11 items-center px-3",
                  !current && "text-teal-strong underline underline-offset-4",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
