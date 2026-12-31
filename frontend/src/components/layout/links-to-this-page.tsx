"use client";

import { useEffect } from "react";

/**
 * A link to the page that is already open leads to its top, for example the logo at the end of the
 * home page. Browsers do that, but Next.js follows links itself and finds nothing to change.
 */
export function LinksToThisPage() {
  useEffect(() => {
    function onClick({ target, ctrlKey, metaKey, shiftKey }: MouseEvent) {
      const link = target instanceof Element ? target.closest("a") : null;
      // What stands after `?` does not matter. Instagram adds something to every link to our site.
      const { origin, pathname } = window.location;
      const toThisPage = link?.origin === origin && link.pathname === pathname && !link.hash;
      const inNewTab = ctrlKey || metaKey || shiftKey;
      if (toThisPage && !inNewTab) window.scrollTo(0, 0);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
