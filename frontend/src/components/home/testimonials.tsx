import { Section, SectionHeading } from "@/components/ui/section";
import { mayPublish, type Testimonial } from "@/content/evidence";
import { type Heading } from "@/content/types";
import { type Locale } from "@/i18n/config";

/** Shows quotes with a complete permission record. Without any, the section does not exist. */
export function Testimonials({
  locale,
  heading,
  testimonials,
}: {
  locale: Locale;
  heading: Heading;
  testimonials: readonly Testimonial[];
}) {
  const allowed = testimonials.filter(({ permission }) => mayPublish(permission));
  if (allowed.length === 0) return null;
  return (
    <Section tone="ivory">
      <SectionHeading {...heading} />
      <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {allowed.map(({ name, quote, role }) => (
          <li key={name} className="rounded-card border border-sand bg-white p-6 shadow-card">
            <blockquote className="text-lead">“{quote[locale]}”</blockquote>
            <p className="mt-4 font-bold">{name}</p>
            <p className="text-muted">{role[locale]}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
