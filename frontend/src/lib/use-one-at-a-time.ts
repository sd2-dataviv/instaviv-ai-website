import { type SubmitEvent, useRef } from "react";

/**
 * For forms: a second press while the first is at work does nothing. The button must not be
 * `disabled` for that, because it would lose the focus, and the keyboard would start again at the
 * top of the page.
 */
export function useOneAtATime(submit: (event: SubmitEvent) => Promise<void>) {
  const running = useRef(false);
  return async (event: SubmitEvent) => {
    event.preventDefault();
    if (running.current) return;
    running.current = true;
    try {
      await submit(event);
    } finally {
      running.current = false;
    }
  };
}
