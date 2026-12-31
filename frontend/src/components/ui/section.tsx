import { type ReactNode } from "react";
import { cx } from "@/lib/cx";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx("mx-auto w-full max-w-[76rem] px-5 sm:px-8", className)}>{children}</div>
  );
}

const tones = {
  white: "bg-white",
  ivory: "bg-ivory",
  lilac: "bg-lilac/50",
  mint: "bg-mint/60",
} as const;

export function Section({
  id,
  tone = "white",
  className,
  children,
}: {
  /** For links to this place. They take the focus along, so that the Tab key goes on from here. */
  id?: string;
  tone?: keyof typeof tones;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      tabIndex={id ? -1 : undefined}
      className={cx("py-16 outline-none sm:py-20 lg:py-24", tones[tone], className)}
    >
      <Container>{children}</Container>
    </section>
  );
}

/** The purple and teal line from the brand concept. */
export function TwoToneLine({ className }: { className?: string }) {
  return (
    <span className={cx("flex gap-2", className)} aria-hidden="true">
      <span className="h-1 w-12 rounded-full bg-purple" />
      <span className="h-1 w-12 rounded-full bg-teal" />
    </span>
  );
}

export function SectionHeading({
  title,
  text,
  align = "center",
}: {
  title: string;
  text?: string;
  align?: "center" | "start";
}) {
  const centered = align === "center";
  return (
    <div className={cx("max-w-2xl", centered && "mx-auto text-center")}>
      <h2 className="text-title">{title}</h2>
      <TwoToneLine className={cx("mt-4", centered && "justify-center")} />
      {text && <p className="mt-5 text-lead text-muted">{text}</p>}
    </div>
  );
}
