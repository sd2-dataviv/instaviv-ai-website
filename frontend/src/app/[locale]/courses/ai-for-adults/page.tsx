import { type Metadata } from "next";
import { PromptActivity } from "@/components/activities/prompt-activity";
import { CoursePage } from "@/components/courses/course-page";
import { getContent } from "@/content";
import { coursePath } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

const slug = "ai-for-adults";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, coursePath(slug), content.courses[slug].meta);
}

export default async function AdultsPage() {
  const { content } = await getContent();
  return (
    <CoursePage slug={slug} activity={<PromptActivity content={content.activities.prompt} />} />
  );
}
