import { useEffect, useRef } from "react";
import { type EnquiryFilter, type EnquiryList } from "@/lib/api/team";
import { focusInView } from "@/lib/focus-in-view";

/**
 * "Show older enquiries" adds rows above itself and disappears after the last ones. The focus moves
 * to the first row that was added, so that the keyboard goes on where the member reads on.
 */
export function useFocusOnAdded(filter: EnquiryFilter, pages: readonly EnquiryList[]) {
  const rows = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** The list for which older ones were asked for. Another filter can bring more rows as well. */
  const asked = useRef<EnquiryFilter | null>(null);
  const count = pages.length;
  const seen = useRef(count);
  const firstAdded = pages.slice(0, -1).flatMap((page) => page.items).length;

  useEffect(() => {
    const added = count > seen.current;
    seen.current = count;
    if (!added || asked.current !== filter) return;
    asked.current = null;
    // Without the button, and in Safari always, the focus is on what surrounds the rows. Anything
    // else is something that the member has gone on to in the meantime.
    const { activeElement } = document;
    if (activeElement !== button.current && !activeElement?.contains(rows.current)) return;
    focusInView(rows.current?.querySelectorAll("li")[firstAdded]?.querySelector("a"));
  }, [filter, count, firstAdded]);

  const noteAsked = () => {
    asked.current = filter;
  };
  return { rows, button, noteAsked };
}
