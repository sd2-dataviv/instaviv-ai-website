import { type ReactNode } from "react";

/** A small picture on a 100 px grid. `alt` is empty when its name stands next to it. */
export function Drawing({
  alt,
  className,
  children,
}: {
  alt: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      focusable="false"
    >
      {children}
    </svg>
  );
}
