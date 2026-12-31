import { useEffect, useRef } from "react";
import { type FieldValues, type FormState } from "react-hook-form";
import { focusInView } from "./focus-in-view";

/**
 * When a form could not be sent because of a mistake, the first wrong field gets the focus, after
 * the messages have moved everything to its place. For forms with `shouldFocusError: false`: the
 * form library itself is too early for Safari.
 */
export function useFocusOnMistake<Values extends FieldValues>({
  errors,
  submitCount,
}: FormState<Values>) {
  const form = useRef<HTMLFormElement>(null);
  const seen = useRef(submitCount);

  useEffect(() => {
    // Messages also come and go while the visitor is typing.
    if (seen.current === submitCount) return;
    seen.current = submitCount;
    const controls = Array.from(form.current?.elements ?? []);
    const wrong = controls.find((control) => (control.getAttribute("name") ?? "") in errors);
    if (wrong instanceof HTMLElement) focusInView(wrong);
  }, [submitCount, errors]);

  return form;
}
