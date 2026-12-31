import { type Metadata } from "next";
import { site } from "@/content/site";
import { type PageMeta } from "@/content/types";
import { defaultLocale, type Locale, locales } from "@/i18n/config";
import { localePath } from "@/i18n/paths";

const openGraphLocale: Record<Locale, string> = { en: "en_IN", hi: "hi_IN" };

/** Title, description, canonical address and the same page in the other languages. */
export function pageMetadata(locale: Locale, path: string, meta: PageMeta): Metadata {
  const url = localePath(locale, path);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(locales.map((other) => [other, localePath(other, path)])),
        "x-default": localePath(defaultLocale, path),
      },
    },
    openGraph: {
      type: "website",
      siteName: site.name,
      title: meta.title,
      description: meta.description,
      url,
      locale: openGraphLocale[locale],
      // Made by `scripts/share-images.mjs`.
      images: [{ url: `/share-${locale}.jpg`, width: 1200, height: 630, alt: site.name }],
    },
    twitter: { card: "summary_large_image" },
  };
}
