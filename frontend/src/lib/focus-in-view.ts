/**
 * Gives the focus to an element and brings it into view. Browsers should do both, but Safari never
 * scrolls to a button, and to a field only if nothing else on the page changes at that moment.
 */
export function focusInView(element: HTMLElement | null | undefined): void {
  if (!element) return;
  element.focus({ preventScroll: true });
  // The browser knows what the header covers, and moves nothing if the element can be seen.
  const before = window.scrollY;
  element.scrollIntoView({ block: "nearest" });
  if (window.scrollY !== before) element.scrollIntoView({ block: "center" });
}
