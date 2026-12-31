import { type Metadata } from "next";
import { PatternsActivity } from "@/components/activities/patterns-activity";
import { CoursePage } from "@/components/courses/course-page";
import { getContent } from "@/content";
import { coursePath } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

const slug = "ai-for-kids";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, coursePath(slug), content.courses[slug].meta);
}

export default async function KidsPage() {
  const { content } = await getContent();
  return (
    <CoursePage slug={slug} activity={<PatternsActivity content={content.activities.patterns} />} />
  );
}
