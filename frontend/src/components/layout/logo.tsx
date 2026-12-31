import Link from "next/link";
import { LogoMark } from "@/components/illustrations/logo-mark";
import { site } from "@/content/site";
import { cx } from "@/lib/cx";

export function Logo({ href, light = false }: { href: string; light?: boolean }) {
  return (
    <Link href={href} className="inline-flex min-h-11 shrink-0 items-center gap-2.5">
      <LogoMark className={cx("size-9 shrink-0", light && "rounded-lg bg-white p-1")} />
      <span className="text-lg leading-none font-extrabold tracking-tight whitespace-nowrap">
        {site.name}
      </span>
    </Link>
  );
}
