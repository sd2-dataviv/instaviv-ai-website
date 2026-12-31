import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { type Content } from "@/content/types";
import { type Locale } from "@/i18n/config";

/** Helpers for tests about the copy. */
export const contents: Record<Locale, Content> = { en, hi };

/** Every text with its place, for example "home.hero.title". */
export function textsOf(node: unknown, place = ""): [place: string, text: string][] {
  if (typeof node === "string") return [[place, node]];
  if (typeof node !== "object" || node === null) return [];
  return Object.entries(node).flatMap(([key, value]) =>
    textsOf(value, place ? `${place}.${key}` : key),
  );
}
