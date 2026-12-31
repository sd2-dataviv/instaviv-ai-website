import { z } from "zod";
import { type EnquiryFailure } from "@/content/types";
import { track } from "@/lib/analytics";
import { ApiError } from "@/lib/api/client";
import { createEnquiry, type EnquiryCreate } from "@/lib/api/enquiries";
import { currentCampaign } from "@/lib/campaign";
import { consentVersion, type EnquiryField, type EnquiryValues } from "@/lib/enquiry";
import { keyFor } from "@/lib/enquiry-draft";

function toRequest(values: EnquiryValues, website: string): EnquiryCreate {
  const { origin, pathname } = window.location;
  return {
    name: values.name,
    phone: values.phone,
    email: values.email,
    course: values.course,
    preferred_language: values.language,
    consent: values.consent,
    consent_version: consentVersion,
    // Without the query: course and campaign have their own fields, and the rest is nobody's business.
    page: origin + pathname,
    ...currentCampaign(),
    website,
  };
}

function failureOf({ status }: ApiError, wasOnline: boolean): EnquiryFailure {
  if (status === 429) return "busy";
  if (status !== 0 && status !== 504) return "unavailable";
  // A connection that broke off on the way may have delivered the enquiry.
  return wasOnline ? "connection" : "offline";
}

const refusal = z.array(z.object({ field: z.string() }));
const formFields: Partial<Record<string, EnquiryField>> = {
  name: "name",
  phone: "phone",
  email: "email",
  course: "course",
  preferred_language: "language",
  consent: "consent",
};

/** The fields that the API refused, in case its rules are stricter than those of the form. */
function refusedFields({ status, details }: ApiError): EnquiryField[] {
  const problems = status === 422 ? refusal.safeParse(details).data : undefined;
  return (problems ?? []).flatMap(({ field }) => formFields[field] ?? []);
}

/** The key of the last enquiry in the statistics. The same key again is the same enquiry. */
let countedKey = "";

type Outcome =
  | { readonly kind: "stored" }
  | { readonly kind: "refused"; readonly fields: readonly EnquiryField[] }
  | { readonly kind: "failed"; readonly failure: EnquiryFailure };

export async function sendEnquiry(values: EnquiryValues, website: string): Promise<Outcome> {
  const wasOnline = navigator.onLine;
  const key = keyFor(values);
  try {
    await createEnquiry(toRequest(values, website), key);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const fields = refusedFields(error);
    if (fields.length > 0) return { kind: "refused", fields };
    return { kind: "failed", failure: failureOf(error, wasOnline) };
  }
  if (key !== countedKey) track("generate_lead", { course: values.course });
  countedKey = key;
  return { kind: "stored" };
}
