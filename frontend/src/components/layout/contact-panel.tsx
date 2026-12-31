import { type ReactNode } from "react";
import { Section } from "@/components/ui/section";
import { type CommonContent, type Heading } from "@/content/types";
import { ContactLinks } from "./contact-links";

/** The purple panel that closes a page: one clear next step and a way to reach a person. */
export function ContactPanel({
  heading,
  common,
  tone = "ivory",
  children,
}: {
  heading: Heading;
  common: CommonContent;
  /** Different from the section above it. */
  tone?: "ivory" | "white";
  children?: ReactNode;
}) {
  return (
    <Section tone={tone}>
      <div className="rounded-[2rem] bg-purple-strong px-5 py-12 text-center text-white sm:px-10">
        <h2 className="mx-auto max-w-2xl text-title">{heading.title}</h2>
        <p className="mx-auto mt-4 max-w-2xl text-lead text-lilac">{heading.text}</p>
        {children && <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>}
        <ContactLinks labels={common.contact} className="mt-6 justify-center" />
      </div>
    </Section>
  );
}
