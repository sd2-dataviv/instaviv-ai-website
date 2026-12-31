import { Icon } from "@/components/ui/icon";
import { SectionHeading } from "@/components/ui/section";
import { languageSamples } from "@/content/samples";
import { type HomeContent } from "@/content/types";
import { localeNames, locales } from "@/i18n/config";
import { cx } from "@/lib/cx";

export function LanguageSection({ content }: { content: HomeContent["language"] }) {
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <div>
        <SectionHeading title={content.title} text={content.text} align="start" />
        <ol className="mt-8 grid gap-4">
          {content.steps.map((step, index) => (
            <li key={step} className="flex gap-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-strong text-sm font-bold text-white">
                {index + 1}
              </span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </div>
      <figure>
        <figcaption className="mb-4 flex items-center gap-2 font-semibold text-teal-strong">
          <Icon name="globe" />
          {content.sampleQuestion}
        </figcaption>
        {locales.map((locale, index) => {
          const sample = languageSamples[locale];
          return (
            <div
              key={locale}
              lang={locale}
              className={cx(
                "relative rounded-card border border-sand p-6 shadow-card",
                index % 2 === 0 ? "bg-white lg:mr-12" : "z-10 -mt-3 bg-lilac lg:ml-12",
              )}
            >
              <p className="text-sm font-bold text-teal-strong">{localeNames[locale]}</p>
              <p className="mt-1 text-heading">{sample.question}</p>
              <p className="mt-1">{sample.answer}</p>
            </div>
          );
        })}
      </figure>
    </div>
  );
}
