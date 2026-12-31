import { z } from "zod";
import { type components } from "./api/schema";
import { courseSlugs } from "./courses";

/**
 * The enquiry form, checked in the browser for quick help. The API checks everything again and has
 * the last word (`backend/app/schemas/enquiry.py`), so both must stay in step.
 */

/** Goes with every enquiry. Set a new value whenever the consent text changes in any language. */
export const consentVersion = "2026-12-30";

/** Only compiles when website and API offer the same choices: `satisfies` below checks the rest. */
type Same<Ours, Theirs extends Ours> = Theirs;
type Accepted = components["schemas"]["EnquiryCreate"];

export const enquiryCourses = [
  ...courseSlugs,
  "not-sure",
] as const satisfies readonly Accepted["course"][];
export type EnquiryCourse = Same<(typeof enquiryCourses)[number], Accepted["course"]>;

export const enquiryLanguages = [
  "en",
  "hi",
  "other",
] as const satisfies readonly Accepted["preferred_language"][];
export type EnquiryLanguage = Same<
  (typeof enquiryLanguages)[number],
  Accepted["preferred_language"]
>;

/**
 * Numbers and addresses are often pasted together with characters that nobody can see. They must
 * not cause an error that the visitor cannot understand. Hindi needs two of them, the joiners.
 */
const invisible = /[\p{Cc}\p{Cf}\p{Cs}]/gu;
const invisibleExceptJoiners = /(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}]/gu;

/** Spaces are counted last, because a hidden character can stand between two of them. */
const clean = (hidden: RegExp) => (value: string) =>
  value
    .replace(/(?!\ufeff)\s/g, " ") // JavaScript takes this one for a space, but nobody can see it.
    .replace(hidden, "")
    .replace(/ +/g, " ")
    .normalize("NFC")
    .trim();

const cleanName = clean(invisibleExceptJoiners);
const cleanLine = clean(invisible);

const digits = (phone: string) => phone.replace(/\D/g, "");

export const enquirySchema = z.object({
  course: z.enum(enquiryCourses),
  name: z
    .string()
    .overwrite(cleanName)
    .min(2)
    .max(80)
    // \u0970 is the sign for short forms in Hindi, as in "Dr".
    .regex(/^\p{L}(?:\p{L}|\p{M}|[\u200c\u200d\u0970 .'’-])*$/u),
  phone: z
    .string()
    .overwrite(cleanLine)
    // \u2010 to \u2015 are the hyphens and dashes of word processors.
    .regex(/^\+?[\d ()\u2010-\u2015-]+$/)
    .refine((phone) => /^\d{10,15}$/.test(digits(phone)))
    .refine((phone) => new Set(digits(phone)).size > 1),
  email: z
    .string()
    .overwrite(cleanLine)
    .max(120)
    .regex(/^[A-Za-z0-9_][A-Za-z0-9._%+-]*@([A-Za-z0-9-]+\.)+[A-Za-z]{2,}$/)
    .refine((email) => !email.includes("..")),
  language: z.enum(enquiryLanguages),
  consent: z.literal(true),
});

export type EnquiryValues = z.output<typeof enquirySchema>;

/** What stands in the form before it is checked. An empty text means that nothing is chosen yet. */
export interface EnquiryInput {
  course: EnquiryCourse | "";
  name: string;
  phone: string;
  email: string;
  language: EnquiryLanguage | "";
  consent: boolean;
}
export type EnquiryField = keyof EnquiryValues;

export function isEnquiryCourse(value: unknown): value is EnquiryCourse {
  return typeof value === "string" && (enquiryCourses as readonly string[]).includes(value);
}
