"use client";

import { type ReactNode } from "react";
import { LogoMark } from "@/components/illustrations/logo-mark";
import { team } from "@/content/team";
import { useFocusOnMount } from "@/lib/use-focus-on-mount";

export function TeamBrand() {
  return (
    <p className="flex items-center gap-2.5 text-lg leading-none font-extrabold tracking-tight">
      <LogoMark className="size-9 shrink-0" />
      {team.brand}
    </p>
  );
}

/** The frame of everything that comes before the list. */
export function TeamCard({ title, children }: { title: string; children: ReactNode }) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-10">
      <div className="w-full max-w-md rounded-card bg-white p-6 shadow-card sm:p-9">
        <TeamBrand />
        <h1 ref={heading} tabIndex={-1} className="mt-8 text-heading outline-none">
          {title}
        </h1>
        {children}
      </div>
    </main>
  );
}
