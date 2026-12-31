import { type Metadata } from "next";
import { AgentActivity } from "@/components/activities/agent-activity";
import { CoursePage } from "@/components/courses/course-page";
import { getContent } from "@/content";
import { coursePath } from "@/i18n/paths";
import { pageMetadata } from "@/lib/metadata";

const slug = "ai-advanced";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, content } = await getContent();
  return pageMetadata(locale, coursePath(slug), content.courses[slug].meta);
}

export default async function AdvancedPage() {
  const { content } = await getContent();
  return <CoursePage slug={slug} activity={<AgentActivity content={content.activities.agent} />} />;
}
