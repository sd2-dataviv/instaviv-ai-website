import { useEffect, useRef } from "react";
import { focusInView } from "./focus-in-view";

/** The first look at a step, not a change. */
const notSeen = Symbol("not seen");
const controls = "button, a[href], input, select, textarea";

/**
 * When a step replaces the button that was just pressed, the focus would fall back to the top of the
 * page. This moves it to the first control of the new step, which also brings that into view.
 */
export function useKeepFocus<T extends HTMLElement>(step: unknown) {
  const container = useRef<T>(null);
  const previous = useRef<unknown>(notSeen);
  /** Noted here, because Safari does not give the focus to what is tapped. */
  const pressed = useRef<Element | null>(null);

  useEffect(() => {
    const note = ({ target }: MouseEvent) => {
      pressed.current = target instanceof Element ? target.closest(controls) : null;
    };
    document.addEventListener("click", note, true);
    return () => {
      document.removeEventListener("click", note, true);
      // Next.js keeps pages that a visitor has left. Coming back is a first look again.
      previous.current = notSeen;
    };
  }, []);

  useEffect(() => {
    const before = previous.current;
    previous.current = step;
    if (before === notSeen || before === step) return;
    // The visitor goes on where they are when the button is still there or they have left for
    // something else. Otherwise the focus is on an ancestor: the body, or `<main>` in Safari.
    if (!pressed.current || pressed.current.isConnected) return;
    if (!document.activeElement?.contains(container.current)) return;
    focusInView(container.current?.querySelector<HTMLElement>("button, a[href], input"));
  }, [step]);

  return container;
}
