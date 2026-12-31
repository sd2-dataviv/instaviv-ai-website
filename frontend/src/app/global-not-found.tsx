import { type Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { messages } from "@/content/messages";
import { defaultLocale, locales } from "@/i18n/config";
import { localePath, paths } from "@/i18n/paths";
import { jakarta } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found | InstaViv AI",
  robots: { index: false },
};

/** The address is unknown, so the language is too: the page speaks all of them. */
export default function GlobalNotFound() {
  return (
    <html lang={defaultLocale} className={jakarta.variable}>
      <body className="min-h-dvh bg-ivory">
        <Container className="py-5">
          <Logo href="/" />
        </Container>
        <main>
          <Container className="grid gap-10 py-10 sm:py-16">
            {locales.map((locale, index) => {
              const text = messages[locale].notFound;
              const Title = index === 0 ? "h1" : "h2";
              return (
                <div key={locale} lang={locale}>
                  <Title className="text-title">{text.title}</Title>
                  <p className="mt-3 text-lead text-muted">{text.text}</p>
                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <ButtonLink href={localePath(locale, paths.courses)} arrow>
                      {text.courses}
                    </ButtonLink>
                    <Link
                      href={localePath(locale, paths.finder)}
                      className="inline-flex min-h-11 items-center font-bold text-teal-strong underline"
                    >
                      {text.finder}
                    </Link>
                  </div>
                </div>
              );
            })}
          </Container>
        </main>
      </body>
    </html>
  );
}
