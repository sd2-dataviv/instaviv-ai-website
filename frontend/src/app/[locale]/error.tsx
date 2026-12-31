"use client";

import { useParams } from "next/navigation";
import { ContactLinks } from "@/components/layout/contact-links";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { messages } from "@/content/messages";
import { defaultLocale, isLocale } from "@/i18n/config";

/** Shown inside the normal page frame when a page fails in the browser. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  const { locale } = useParams<{ locale: string }>();
  const { error, contact } = messages[isLocale(locale) ? locale : defaultLocale];
  return (
    <Container className="grid justify-items-start gap-5 py-20">
      <h1 className="text-title">{error.title}</h1>
      <p className="max-w-xl text-lead text-muted">{error.text}</p>
      <ContactLinks labels={contact} className="text-teal-strong" />
      <Button onClick={retry}>{error.retry}</Button>
    </Container>
  );
}
