"use client";

import Link from "next/link";
import { type BaseSyntheticEvent, type ReactNode, useId } from "react";
import { type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, fieldLabel, SelectField, TextField } from "@/components/ui/field";
import { type EnquiryFailure, type EnrollContent } from "@/content/types";
import { type CourseSlug, courseSlugs } from "@/lib/courses";
import {
  type EnquiryField,
  type EnquiryInput,
  enquiryLanguages,
  type EnquiryValues,
} from "@/lib/enquiry";
import { useFocusOnMistake } from "@/lib/use-focus-on-mistake";
import { useOneAtATime } from "@/lib/use-one-at-a-time";

/** Not a detail that browsers and password managers know, or they would fill it in for a person. */
const trapName = "subject";

/** What a program has typed into the hidden field. */
function trapValue(event: BaseSyntheticEvent | undefined): string {
  const form: unknown = event?.target;
  return form instanceof HTMLFormElement ? String(new FormData(form).get(trapName) ?? "") : "";
}

export type EnquiryFormState = UseFormReturn<EnquiryInput, unknown, EnquiryValues>;

export function EnquiryForm({
  form,
  content,
  courseNames,
  privacyHref,
  contacts,
  onSend,
}: {
  form: EnquiryFormState;
  content: EnrollContent;
  courseNames: Record<CourseSlug, string>;
  privacyHref: string;
  contacts: ReactNode;
  /** Notes a failure as the `root` error of the form, with the kind of failure as its type. */
  onSend: (values: EnquiryValues, website: string) => Promise<void>;
}) {
  const { register, handleSubmit, formState } = form;
  const { isSubmitting, isSubmitted } = formState;
  const { root, ...errors } = formState.errors;
  const failure = root?.type as EnquiryFailure | undefined;
  const texts = content.form;
  const id = useId();
  const error = (field: EnquiryField) => errors[field] && texts.errors[field];
  const hasErrors = Object.keys(errors).length > 0;
  const submit = useOneAtATime(handleSubmit((values, event) => onSend(values, trapValue(event))));
  const element = useFocusOnMistake(formState);

  return (
    <form
      ref={element}
      noValidate
      // Never used while scripts run. Without it, a browser would put the fields into the address.
      method="post"
      onSubmit={submit}
      className="grid gap-5"
    >
      <SelectField label={texts.labels.course} error={error("course")} {...register("course")}>
        <option value="">{texts.choose}</option>
        {courseSlugs.map((slug) => (
          <option key={slug} value={slug}>
            {courseNames[slug]}
          </option>
        ))}
        <option value="not-sure">{content.notSure.label}</option>
      </SelectField>
      <p className="rounded-control bg-ivory px-4 py-3 text-sm">{texts.parentNote}</p>
      {/* A correction while the enquiry is on its way would be lost. */}
      <TextField
        label={texts.labels.name}
        error={error("name")}
        autoComplete="name"
        readOnly={isSubmitting}
        {...register("name")}
      />
      <TextField
        label={texts.labels.phone}
        hint={texts.hints.phone}
        error={error("phone")}
        type="tel"
        autoComplete="tel"
        readOnly={isSubmitting}
        {...register("phone")}
      />
      <TextField
        label={texts.labels.email}
        error={error("email")}
        type="email"
        autoComplete="email"
        readOnly={isSubmitting}
        {...register("email")}
      />
      <fieldset aria-describedby={errors.language && `${id}-language`}>
        <legend className={fieldLabel}>{texts.labels.language}</legend>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {enquiryLanguages.map((language) => (
            <label
              key={language}
              className="flex min-h-12 grow items-center gap-2.5 rounded-control border-2 border-sand px-4 font-semibold transition-colors hover:border-lilac-strong has-checked:border-purple has-checked:bg-lilac has-checked:text-purple-strong"
            >
              <input
                type="radio"
                value={language}
                className="size-5 shrink-0"
                {...register("language")}
              />
              {texts.languages[language]}
            </label>
          ))}
        </div>
        {errors.language && <FieldError id={`${id}-language`}>{texts.errors.language}</FieldError>}
      </fieldset>
      <div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 size-6 shrink-0"
            aria-invalid={errors.consent ? true : undefined}
            aria-describedby={errors.consent && `${id}-consent`}
            {...register("consent")}
          />
          <span>{texts.labels.consent}</span>
        </label>
        {errors.consent && <FieldError id={`${id}-consent`}>{texts.errors.consent}</FieldError>}
        <Link
          href={privacyHref}
          className="mt-1 ml-9 inline-flex min-h-11 items-center text-sm font-semibold text-teal-strong underline underline-offset-4"
        >
          {texts.privacyLink}
        </Link>
      </div>
      {/* Programs that fill in every field give themselves away here. People never see it. */}
      <div aria-hidden="true" className="sr-only">
        <input type="text" name={trapName} tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        {isSubmitted && hasErrors && (
          <p className="mb-3 font-semibold text-error">{texts.errorSummary}</p>
        )}
        <div role="alert">
          {failure && (
            <div className="mb-4 rounded-2xl bg-error-soft p-5">
              <p className="font-semibold">{content.failure[failure]}</p>
              <p className="mt-3 text-sm">{content.failure.other}</p>
              {contacts}
            </div>
          )}
        </div>
        <Button type="submit" size="lg" busy={isSubmitting} className="w-full">
          {isSubmitting ? texts.sending : texts.submit}
        </Button>
      </div>
    </form>
  );
}
