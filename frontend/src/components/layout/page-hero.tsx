import { type ReactNode } from "react";
import { Container, TwoToneLine } from "@/components/ui/section";
import { type CommonContent } from "@/content/types";
import { type Locale } from "@/i18n/config";
import { cx } from "@/lib/cx";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

const tones = { ivory: "bg-ivory", lilac: "bg-lilac/60", mint: "bg-mint/70" } as const;

/** Top of every page except the home page: where am I, what is this, what can I do. */
export function PageHero({
  locale,
  common,
  trail,
  eyebrow,
  title,
  text,
  tone = "ivory",
  art,
  className,
  children,
}: {
  locale: Locale;
  common: CommonContent;
  trail: readonly Crumb[];
  eyebrow?: string;
  title: string;
  text: string;
  tone?: keyof typeof tones;
  art?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <section className={cx("pt-3 pb-12 lg:pt-5 lg:pb-16", tones[tone], className)}>
      <Container>
        <Breadcrumbs locale={locale} common={common} trail={trail} />
        <div
          className={cx(
            "mt-6 grid items-center gap-8 lg:mt-8",
            Boolean(art) && "lg:grid-cols-[1.2fr_1fr]",
          )}
        >
          <div className="max-w-2xl">
            {eyebrow && <p className="mb-2 text-lead font-bold text-teal-strong">{eyebrow}</p>}
            <h1 className="text-display">{title}</h1>
            <TwoToneLine className="mt-5" />
            <p className="mt-5 text-lead text-muted">{text}</p>
            {children}
          </div>
          {art}
        </div>
      </Container>
    </section>
  );
}
