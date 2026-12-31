import { type EnquiryInput, type EnquiryValues } from "./enquiry";
import { randomId } from "./id";

/**
 * What a visitor has typed but not sent yet. The forms of all languages share it, so nobody has to
 * type it again after a look at another course or a change of the language. It is personal, so it
 * stays in memory: closing or reloading the page deletes it.
 */

type LinkedCourse = EnquiryInput["course"];

/** The first entry of the course list, and the course of a link that names none. */
export const noCourse = "";

/** Every field has a value. For one without, the form would keep what the page still shows. */
export function emptyForm(course: LinkedCourse): EnquiryInput {
  return { course, name: "", phone: "", email: "", language: "", consent: false };
}

let draft: { readonly link: LinkedCourse; readonly values: EnquiryInput } | null = null;
let attempt = { data: "", key: "" };

export function keepDraft(link: LinkedCourse, values: EnquiryInput): void {
  draft = { link, values };
}

export function forgetDraft(): void {
  draft = null;
}

/** How a form starts when the link that led to it names this course. */
export function startValues(link: LinkedCourse): EnquiryInput {
  if (!draft) return emptyForm(link);
  const { values } = draft;
  // A link to another course is a new choice. The same link does not undo a change in the list.
  const isNewChoice = link !== noCourse && link !== draft.link;
  return {
    ...values,
    course: isNewChoice ? link : values.course || link,
    // Agreed to only by those who have seen the text on this page.
    consent: false,
  };
}

const details = ["course", "name", "phone", "email", "language"] as const;

export function sameDetails(one: EnquiryInput, other: EnquiryInput): boolean {
  return details.every((name) => one[name] === other[name]);
}

/** Whether the visitor has typed nothing else since then, in any language. */
export function isDraft(values: EnquiryInput): boolean {
  return draft !== null && sameDetails(draft.values, values);
}

/**
 * The key of an enquiry. It stays the same while the visitor sends the same details, so the API
 * stores them once. That includes a visitor who has changed the language before the answer came. The
 * API compares the same five details.
 */
export function keyFor(values: EnquiryValues): string {
  const data = JSON.stringify(details.map((name) => values[name]));
  if (attempt.data !== data) attempt = { data, key: randomId() };
  return attempt.key;
}

/** From now on the same details are another enquiry, for example for a second child. */
export function forgetAttempt(): void {
  attempt = { data: "", key: "" };
}
