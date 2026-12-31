"use client";

import { useEffect } from "react";

/**
 * Links that stay on the page that is open. Next.js follows links itself and does too little here:
 * nothing for a link to the top or to a place that stands in the address already, and it would open
 * the next page at that place as well. After a plain link to a place, Back would not work.
 */
export function LinksToThisPage() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      // What stands after `?` does not matter. Instagram adds something to every link to our site.
      const { origin, pathname, hash } = window.location;
      const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (link?.origin !== origin || link.pathname !== pathname || opensElsewhere) return;
      if (!link.hash) {
        window.scrollTo(0, 0);
        return;
      }
      event.preventDefault();
      if (link.hash !== hash) window.history.pushState(null, "", link.hash);
      const place = document.getElementById(link.hash.slice(1));
      place?.scrollIntoView();
      place?.focus({ preventScroll: true });
    }
    // On the way down to the link, so before Next.js.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
