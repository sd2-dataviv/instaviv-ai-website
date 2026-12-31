import { notFound } from "next/navigation";
import { locale as localeParam } from "next/root-params";
import { isLocale, type Locale } from "@/i18n/config";
import { en } from "./en";
import { hi } from "./hi";
import { type Content } from "./types";

const byLocale: Record<Locale, Content> = { en, hi };

export function contentFor(locale: Locale): Content {
  return byLocale[locale];
}

/** Copy for the language of the current page. Server components only. */
export async function getContent(): Promise<{ locale: Locale; content: Content }> {
  const locale = await localeParam();
  if (!locale || !isLocale(locale)) notFound();
  return { locale, content: contentFor(locale) };
}
