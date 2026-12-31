import { useEffect, useRef } from "react";
import { focusInView } from "./focus-in-view";

/**
 * For the heading of something that has replaced what the visitor was working with. The focus brings
 * it into view, and screen readers read it. The heading needs `tabIndex={-1}`.
 */
export function useFocusOnMount<T extends HTMLElement>() {
  const element = useRef<T>(null);
  useEffect(() => focusInView(element.current), []);
  return element;
}
