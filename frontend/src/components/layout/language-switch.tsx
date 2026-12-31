"use client";

import Link from "next/link";
import { useRouter, useSelectedLayoutSegments } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { type Locale, localeNames, locales } from "@/i18n/config";
import { localePath } from "@/i18n/paths";
import { cx } from "@/lib/cx";
import { pageBefore } from "@/lib/page-before";

/** Only the page that the browser has loaded can follow a tap from before the scripts were ready. */
let justLoaded = true;

/**
 * Opens the same page in another language. The page comes from the route, not from the address bar,
 * so the prerendered link is already the right one. What stands after `?` (chosen course, campaign)
 * is only known in the browser and is added on click, or on arrival if the tap came too early.
 */
export function LanguageSwitch({
  current,
  label,
  className,
}: {
  current: Locale;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const path = `/${useSelectedLayoutSegments().join("/")}`;
  const others = locales.filter((locale) => locale !== current);

  useEffect(() => {
    if (!justLoaded) return;
    justLoaded = false;
    const before = pageBefore();
    if (!before?.search || window.location.search) return;
    const inOtherLanguage = locales.some(
      (locale) => locale !== current && localePath(locale, path) === before.pathname,
    );
    if (inOtherLanguage) {
      router.replace(`${localePath(current, path)}${before.search}`, { scroll: false });
    }
  }, [current, path, router]);

  if (others.length === 0) return null;

  return (
    <nav aria-label={label} className={cx("flex items-center gap-1", className)}>
      {others.map((locale) => {
        const href = localePath(locale, path);
        return (
          <Link
            key={locale}
            href={href}
            lang={locale}
            hrefLang={locale}
            onNavigate={(event) => {
              const { search } = window.location;
              if (!search) return;
              event.preventDefault();
              router.push(`${href}${search}`);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 font-semibold text-teal-strong transition-colors hover:bg-mint"
          >
            <Icon name="globe" className="size-5" />
            {localeNames[locale]}
          </Link>
        );
      })}
    </nav>
  );
}
