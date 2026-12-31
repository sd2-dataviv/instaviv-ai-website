import Link from "next/link";
import { type ComponentProps, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./icon";

type Variant = "primary" | "secondary" | "quiet" | "light";
type Size = "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-purple text-white shadow-card hover:bg-purple-strong",
  secondary: "border-2 border-teal bg-white text-teal-strong hover:bg-mint",
  quiet: "text-purple hover:bg-lilac",
  light: "bg-white text-purple-strong hover:bg-lilac",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-5 py-2 text-base",
  lg: "min-h-13 px-6 py-3 text-[1.0625rem]",
};

function buttonClass(variant: Variant, size: Size, className?: string): string {
  return cx(
    "group inline-flex items-center justify-center gap-2 rounded-control text-center leading-tight font-bold",
    "transition-colors duration-200 disabled:opacity-60 aria-disabled:opacity-60",
    variants[variant],
    sizes[size],
    className,
  );
}

interface Look {
  variant?: Variant;
  size?: Size;
  /** Shows the small arrow that marks a step forward. */
  arrow?: boolean;
  children: ReactNode;
}

function Arrow() {
  return (
    <Icon
      name="arrow-right"
      className="size-5 shrink-0 transition-transform duration-300 ease-soft group-hover:translate-x-1"
    />
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  arrow = false,
  className,
  children,
  ...link
}: Look & ComponentProps<typeof Link>) {
  return (
    <Link {...link} className={buttonClass(variant, size, className)}>
      {children}
      {arrow && <Arrow />}
    </Link>
  );
}

interface ButtonProps extends Look, Omit<ComponentProps<"button">, "children"> {
  /**
   * What the button has started is still running. Unlike a disabled button it keeps the focus, so
   * the one who handles the press must ignore a second one.
   */
  busy?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  arrow = false,
  busy = false,
  className,
  children,
  type = "button",
  ...button
}: ButtonProps) {
  return (
    <button
      {...button}
      type={type}
      aria-disabled={busy || undefined}
      className={buttonClass(variant, size, className)}
    >
      {children}
      {arrow && <Arrow />}
    </button>
  );
}
