import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useLayoutEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { type EnquiryInput, enquirySchema, type EnquiryValues } from "@/lib/enquiry";
import { keepDraft, sameDetails, startValues } from "@/lib/enquiry-draft";

/** The form, with what the visitor has already typed on this page or in the other language. */
export function useDraftForm(linkedCourse: EnquiryInput["course"]) {
  const form = useForm<EnquiryInput, unknown, EnquiryValues>({
    resolver: zodResolver<EnquiryInput, unknown, EnquiryValues>(enquirySchema),
    mode: "onTouched",
    shouldFocusError: false,
    // A message moves everything below it, and the finger may be on its way to the next field.
    delayError: 300,
    defaultValues: startValues(linkedCourse),
  });
  const course = useWatch({ control: form.control, name: "course" });

  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ values }) => keepDraft(linkedCourse, values),
      }),
    [form, linkedCourse],
  );
  // Next.js shows a page again that the visitor has left. The draft may have changed since then.
  useLayoutEffect(() => {
    const latest = startValues(linkedCourse);
    if (!sameDetails(form.getValues(), latest)) form.reset(latest);
  }, [form, linkedCourse]);

  return { form, course };
}
