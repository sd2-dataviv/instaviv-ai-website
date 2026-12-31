import { ContactLinks } from "@/components/layout/contact-links";
import { Icon, type IconName } from "@/components/ui/icon";
import { courseFacts } from "@/content/facts";
import { type CommonContent, type CoursePageContent, type FactKey } from "@/content/types";
import { type CourseSlug } from "@/lib/courses";
import { factText, mustKnowFacts } from "@/lib/facts";

const icons: Record<FactKey, IconName> = {
  price: "rupee",
  age: "user",
  effort: "clock",
  languages: "globe",
  certificate: "certificate",
  codingNeeded: "code",
  selfPaced: "clock",
  assistant: "chat",
};

const benefits: readonly FactKey[] = ["selfPaced", "assistant"];

/**
 * Confirmed facts with their value. What is not confirmed is named openly, with a way to ask,
 * and never guessed.
 */
export function CourseFacts({
  slug,
  common,
  labels,
  prerequisites,
  method,
}: {
  slug: CourseSlug;
  common: CommonContent;
  labels: Pick<CoursePageContent, "prerequisites" | "method">;
  prerequisites: string;
  method: string;
}) {
  const text = (key: FactKey) => factText(key, courseFacts[slug], common);
  const confirmed = [...mustKnowFacts, ...benefits].flatMap((key) => {
    const value = text(key);
    return value === null
      ? []
      : [{ key, icon: icons[key], label: common.facts.labels[key], value }];
  });
  const open = mustKnowFacts.filter((key) => text(key) === null);

  return (
    <div className="rounded-card border border-sand bg-white p-5 shadow-card sm:p-8">
      <h2 className="text-heading">{common.facts.title}</h2>
      <dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
        {confirmed.map(({ key, icon, label, value }) => (
          <Fact key={key} icon={icon} label={label} value={value} />
        ))}
        <Fact icon="book" label={labels.prerequisites} value={prerequisites} />
        <Fact icon="flask" label={labels.method} value={method} />
      </dl>
      {open.length > 0 && (
        <div className="mt-6 rounded-2xl bg-ivory p-5">
          <p className="font-bold">{common.facts.askTitle}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {open.map((key) => (
              <li
                key={key}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3 py-1 text-sm font-semibold"
              >
                <Icon name={icons[key]} className="size-4 text-teal" />
                {common.facts.labels[key]}
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-3xl text-muted">{common.facts.askNote}</p>
          <ContactLinks labels={common.contact} className="mt-1 text-teal-strong" />
        </div>
      )}
    </div>
  );
}

/** The icon stands inside the term, because a group in a definition list may hold nothing else. */
function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="relative min-h-10 pl-13">
      <dt className="text-sm font-semibold text-muted">
        <span className="absolute top-0 left-0 grid size-10 place-items-center rounded-full bg-mint text-teal-strong">
          <Icon name={icon} />
        </span>
        {label}
      </dt>
      <dd className="leading-snug font-bold">{value}</dd>
    </div>
  );
}
