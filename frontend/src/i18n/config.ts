/**
 * Languages of the public site. To add one: add it here, add a folder with the same shape under
 * `src/content/`, and the compiler lists everything that is missing. See ADR-0003.
 */
export const locales = ["en", "hi"] as const;

export type Locale = (typeof locales)[number];

/** English pages have no prefix (`/courses`), so links already shared on Instagram keep working. */
export const defaultLocale: Locale = "en";

/** Each language in its own script, because that is how its readers look for it. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  hi: "हिंदी",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
