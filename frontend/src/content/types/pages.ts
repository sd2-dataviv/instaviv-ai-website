import { type EnquiryField, type EnquiryLanguage } from "@/lib/enquiry";
import { type Heading, type PageMeta } from "./shared";

export interface HowItWorksContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly methods: Heading;
  readonly enrolling: Heading & { readonly steps: readonly Heading[] };
}

export interface LabsContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly about: Heading & { readonly points: readonly string[] };
  readonly photos: Heading;
  /** Shown instead of photos while none has a permission. */
  readonly noPhotos: string;
  readonly activities: Heading;
  readonly institutions: Heading;
}

export interface PrivacyContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly updated: string;
  readonly sections: readonly {
    readonly title: string;
    readonly paragraphs: readonly string[];
    readonly points?: readonly string[];
  }[];
  readonly contact: string;
}

export type EnquiryFailure = "offline" | "connection" | "busy" | "unavailable";

export interface EnrollContent {
  readonly meta: PageMeta;
  readonly heading: Heading;
  readonly chooseTitle: string;
  readonly chosenTitle: string;
  readonly change: string;
  readonly notSure: { readonly label: string; readonly text: string };
  /** Above the titles of the course outline. */
  readonly topics: string;
  readonly courseLink: string;
  readonly form: {
    readonly title: string;
    readonly parentNote: string;
    readonly labels: Record<EnquiryField, string>;
    readonly hints: { readonly phone: string };
    readonly languages: Record<EnquiryLanguage, string>;
    readonly choose: string;
    readonly privacyLink: string;
    readonly errors: Record<EnquiryField, string>;
    readonly errorSummary: string;
    readonly submit: string;
    readonly sending: string;
    /** In the place of the form until it is there. Stays when the browser cannot load it. */
    readonly loading: string;
  };
  /** Each says whether the enquiry was sent and that the typed text is still there. */
  readonly failure: Record<EnquiryFailure, string> & { readonly other: string };
  readonly success: Heading & {
    readonly notSureText: string;
    readonly another: string;
    readonly activity: string;
  };
}
