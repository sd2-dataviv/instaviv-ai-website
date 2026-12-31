import { FactValue } from "@/components/courses/fact-value";
import { Icon } from "@/components/ui/icon";
import { type Content, type FaqItem } from "@/content/types";
import { courseSlugs } from "@/lib/courses";

/** Native disclosure elements: they work before any script has loaded and are searchable. */
export function FaqList({ items, content }: { items: readonly FaqItem[]; content: Content }) {
  return (
    <div className="divide-y divide-sand rounded-card border border-sand bg-white shadow-card">
      {items.map((item) => (
        <details key={item.question} className="group px-5 sm:px-7">
          <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-4 text-lead leading-snug font-bold">
            {item.question}
            <Icon
              name="chevron-down"
              className="size-5 shrink-0 text-purple transition-transform duration-200 group-open:rotate-180"
            />
          </summary>
          <div className="max-w-3xl pb-6">
            <p>{item.answer}</p>
            {item.fact && <FactByCourse fact={item.fact} content={content} />}
          </div>
        </details>
      ))}
    </div>
  );
}

function FactByCourse({ fact, content }: { fact: NonNullable<FaqItem["fact"]>; content: Content }) {
  return (
    <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
      {courseSlugs.map((slug) => (
        <div key={slug} className="flex justify-between gap-4 rounded-xl bg-ivory px-4 py-2">
          <dt>{content.courses[slug].name}</dt>
          <dd className="text-right">
            <FactValue course={slug} fact={fact} common={content.common} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
