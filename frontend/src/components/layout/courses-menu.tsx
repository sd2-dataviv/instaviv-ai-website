"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cx } from "@/lib/cx";

/** Expandable "Courses" menu for wide screens. The links inside are rendered on the server. */
export function CoursesMenu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const page = useSelectedLayoutSegments().join("/");

  // Closes when the visitor leaves the page, also with Back.
  useEffect(() => () => setOpen(false), [page]);
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false);
      }}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-1 font-semibold transition-colors hover:text-purple"
      >
        {label}
        <Icon
          name="chevron-down"
          className={cx("size-4 transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="animate-pop absolute top-full left-1/2 mt-2 w-[min(58rem,calc(100vw-4rem))] -translate-x-1/2 rounded-card border border-sand bg-white p-5 shadow-lift"
      >
        {children}
      </div>
    </div>
  );
}
