import { type Locale } from "@/i18n/config";

/**
 * Fills `{name}` placeholders in a text from the content files. Texts stay plain strings, so they
 * can be passed to client components and translated without touching code.
 */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    return value === undefined ? placeholder : String(value);
  });
}

const indian = new Intl.NumberFormat("en-IN");

/** 1,00,000: grouped the Indian way, with the same digits in every language of the site. */
export function formatNumber(value: number): string {
  return indian.format(value);
}

/** An ISO date as readers in India write it: "30 December 2026". */
export function formatDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(`${locale}-IN`, {
    dateStyle: "long",
    numberingSystem: "latn",
    timeZone: "UTC",
  }).format(new Date(date));
}
