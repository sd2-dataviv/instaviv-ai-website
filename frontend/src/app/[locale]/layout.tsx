import { type Metadata, type Viewport } from "next";
import { type ReactNode } from "react";
import { VisitTracking } from "@/components/analytics/visit-tracking";
import { LinksToThisPage } from "@/components/layout/links-to-this-page";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getContent } from "@/content";
import { site } from "@/content/site";
import { locales } from "@/i18n/config";
import { cx } from "@/lib/cx";
import { env } from "@/lib/env";
import { devanagari, jakarta } from "../fonts";
import "../globals.css";

/** The build fails if a public page starts to depend on request data (ADR-0004). */
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: site.name, template: `%s | ${site.name}` },
  applicationName: site.name,
};

export const viewport: Viewport = { themeColor: "#7138b8" };

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const { locale, content } = await getContent();
  return (
    <html lang={locale} className={cx(jakarta.variable, devanagari.variable)}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="sr-only z-50 rounded-control bg-purple px-5 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {content.common.skipToContent}
        </a>
        <SiteHeader locale={locale} content={content} />
        <main id="content" tabIndex={-1} className="grow outline-none">
          {children}
        </main>
        <SiteFooter locale={locale} content={content} />
        <LinksToThisPage />
        <VisitTracking siteUrl={env.siteUrl} gaId={env.gaId} gtmId={env.gtmId} />
      </body>
    </html>
  );
}
