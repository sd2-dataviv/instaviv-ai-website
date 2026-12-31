import { type MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { coursePath, localePath, paths } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";
import { env } from "@/lib/env";

/** Every public page in every language, each with its translations. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [...Object.values(paths), ...courseSlugs.map(coursePath)];
  return pages.flatMap((page) => {
    const address = (locale: (typeof locales)[number]) => env.siteUrl + localePath(locale, page);
    const languages = Object.fromEntries(locales.map((locale) => [locale, address(locale)]));
    return locales.map((locale) => ({ url: address(locale), alternates: { languages } }));
  });
}
