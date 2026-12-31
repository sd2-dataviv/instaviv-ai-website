import { type StaticImageData } from "next/image";
import { type Locale } from "@/i18n/config";

/**
 * Photos and quotes of real people and institutions. The proposal requires permission for client
 * names, logos, endorsements and identifiable students, so a record cannot be written without one.
 * While a list is empty, the matching section is not shown at all.
 */
export interface Permission {
  /** Who gave it, for example "Registrar, <institution>". */
  readonly givenBy: string;
  /** ISO date of the written permission. */
  readonly date: string;
  /** Where the signed document is kept. Never published. */
  readonly record: string;
  /** Required when a person under 18 can be recognized. */
  readonly parentConsent: boolean | "nobody under 18";
}

export interface LabPhoto {
  readonly image: StaticImageData;
  readonly institution: string;
  readonly alt: Record<Locale, string>;
  readonly caption: Record<Locale, string>;
  readonly permission: Permission;
}

export interface Testimonial {
  readonly quote: Record<Locale, string>;
  readonly name: string;
  readonly role: Record<Locale, string>;
  readonly permission: Permission;
}

export const labPhotos: readonly LabPhoto[] = [];
export const testimonials: readonly Testimonial[] = [];

/** Second gate: a record whose permission is incomplete is never shown. */
export function mayPublish(permission: Permission): boolean {
  return (
    permission.givenBy.trim() !== "" &&
    permission.record.trim() !== "" &&
    !Number.isNaN(Date.parse(permission.date)) &&
    permission.parentConsent !== false
  );
}
