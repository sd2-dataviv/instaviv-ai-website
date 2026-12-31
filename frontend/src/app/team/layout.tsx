import { type Metadata, type Viewport } from "next";
import { connection } from "next/server";
import { type ReactNode } from "react";
import { team } from "@/content/team";
import { jakarta } from "../fonts";
import "../globals.css";

/**
 * Root of the private team page: no analytics, no public navigation, not indexed. It is rendered for
 * every request, because its security policy needs a fresh nonce (ADR-0004, `proxy.ts`).
 */
export const instant = false;

export const metadata: Metadata = {
  title: team.brand,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  // That file is about the public site, and the hostname of the team does not have it.
  manifest: null,
};

export const viewport: Viewport = { themeColor: "#7138b8" };

export default async function TeamLayout({ children }: { children: ReactNode }) {
  await connection();
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-dvh bg-ivory">{children}</body>
    </html>
  );
}
