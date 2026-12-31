"use client";

import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { type ReactNode } from "react";
import { cx } from "@/lib/cx";

/** A link that tells screen readers and eyes that it is the current page. */
export function NavLink({
  href,
  path,
  className,
  children,
}: {
  href: string;
  /** The same page without a language prefix, to compare with the current one. */
  path: string;
  className?: string;
  children: ReactNode;
}) {
  const current = `/${useSelectedLayoutSegments().join("/")}` === path;
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cx(
        "inline-flex min-h-11 items-center font-semibold transition-colors hover:text-purple",
        current && "text-purple",
        className,
      )}
    >
      {children}
    </Link>
  );
}
