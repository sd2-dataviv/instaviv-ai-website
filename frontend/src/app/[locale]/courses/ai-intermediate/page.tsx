import { type Metadata } from "next";
import { NextWordActivity } from "@/components/activities/next-word-activity";
import { CoursePage } from "@/components/courses/course-page";
import { getContent } from "@/content";
import { coursePath } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

const slug = "ai-intermediate";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, coursePath(slug), content.courses[slug].meta);
}

export default async function IntermediatePage() {
  const { content } = await getContent();
  return (
    <CoursePage slug={slug} activity={<NextWordActivity content={content.activities.nextWord} />} />
  );
}
