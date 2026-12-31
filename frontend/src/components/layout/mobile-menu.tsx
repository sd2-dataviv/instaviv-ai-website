"use client";

import { useSelectedLayoutSegments } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { Icon } from "@/components/ui/icon";

/** What a button does to a dialog. The types of React do not know these attributes yet. */
const command = (name: "show-modal" | "close", dialogId: string) => ({
  command: name,
  commandfor: dialogId,
});

/**
 * Full-screen menu for phones. A native modal dialog keeps the focus inside, closes with Escape
 * and returns the focus to the button. New browsers open and close it themselves (`command`), so it
 * works before the scripts are ready. `onClick` does the same for the others.
 */
export function MobileMenu({
  label,
  openLabel,
  closeLabel,
  header,
  children,
}: {
  label: string;
  openLabel: string;
  closeLabel: string;
  header: ReactNode;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const page = useSelectedLayoutSegments().join("/");
  // Closes when the visitor leaves the page, also with Back. An open menu that is not shown any more
  // would block the whole site.
  useEffect(() => {
    const menu = dialog.current;
    return () => menu?.close();
  }, [page]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        {...command("show-modal", id)}
        onClick={(event) => {
          // Safari does not give it the focus, and would not know where to return to.
          event.currentTarget.focus();
          dialog.current?.showModal();
        }}
        // Only the button goes away on wide screens. A tablet can be turned while the menu is open.
        className="inline-flex size-11 items-center justify-center rounded-control hover:bg-lilac lg:hidden"
      >
        <Icon name="menu" className="size-7" />
        <span className="sr-only">{openLabel}</span>
      </button>
      <dialog
        ref={dialog}
        id={id}
        aria-label={label}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) dialog.current?.close();
        }}
        className="animate-pop m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-white text-charcoal"
      >
        <div className="flex h-16 items-center justify-between border-b border-sand px-5">
          {header}
          <button
            type="button"
            {...command("close", id)}
            onClick={() => dialog.current?.close()}
            className="inline-flex size-11 items-center justify-center rounded-control hover:bg-lilac"
          >
            <Icon name="close" className="size-7" />
            <span className="sr-only">{closeLabel}</span>
          </button>
        </div>
        <div className="px-5 pt-6 pb-10">{children}</div>
      </dialog>
    </>
  );
}
