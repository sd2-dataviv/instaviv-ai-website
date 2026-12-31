import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { site } from "@/content/site";
import { type Content, type PageMeta } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { type CoursePath, coursePath, paths, type PublicPath } from "@/i18n/paths";
import { courseSlugs } from "@/lib/courses";

export const contents: Record<Locale, Content> = { en, hi };

/** Every public page, without a language prefix. */
export const publicPages: readonly PublicPath[] = [
  ...Object.values(paths),
  ...courseSlugs.map(coursePath),
];

/** The title and description of every page. A page that is missing here does not compile. */
export function metaOf(content: Content): Record<PublicPath, PageMeta> {
  return {
    [paths.home]: content.home.meta,
    [paths.courses]: content.coursesPage.meta,
    [paths.youngAdults]: content.youngAdults.meta,
    [paths.finder]: content.finder.meta,
    [paths.howItWorks]: content.howItWorks.meta,
    [paths.aiLabs]: content.labs.meta,
    [paths.faq]: content.faq.meta,
    [paths.enroll]: content.enroll.meta,
    [paths.privacy]: content.privacy.meta,
    ...(Object.fromEntries(
      courseSlugs.map((slug) => [coursePath(slug), content.courses[slug].meta]),
    ) as Record<CoursePath, PageMeta>),
  };
}

/** Phone, WhatsApp and email. */
export const waysToReachUs = [site.phone.href, site.whatsapp, site.email.href];
