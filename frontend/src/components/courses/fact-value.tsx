import { courseFacts } from "@/content/facts";
import { type CommonContent, type FactKey } from "@/content/types";
import { type CourseSlug } from "@/lib/courses";
import { factText } from "@/lib/facts";

/** A confirmed fact, or an honest "Ask us". There is no third case. */
export function FactValue({
  course,
  fact,
  common,
}: {
  course: CourseSlug;
  fact: FactKey;
  common: CommonContent;
}) {
  const text = factText(fact, courseFacts[course], common);
  if (text === null) return <span className="font-medium text-muted">{common.facts.ask}</span>;
  return <span className="font-bold">{text}</span>;
}
