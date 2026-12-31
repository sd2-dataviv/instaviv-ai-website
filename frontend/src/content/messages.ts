import { type Locale } from "@/i18n/config";
import { type CommonContent } from "./types";

/**
 * Texts for pages that cannot load the copy of one language: the error page runs in the browser, and
 * the "not found" page does not know the language of an unknown address.
 */
export const messages: Record<
  Locale,
  {
    readonly contact: CommonContent["contact"];
    readonly error: { readonly title: string; readonly text: string; readonly retry: string };
    readonly notFound: {
      readonly title: string;
      readonly text: string;
      readonly courses: string;
      readonly finder: string;
    };
  }
> = {
  en: {
    contact: { call: "Call", whatsapp: "WhatsApp", email: "Email" },
    error: {
      title: "Something went wrong",
      text: "This page could not be shown. Please try again. If it keeps happening, call or message us:",
      retry: "Try again",
    },
    notFound: {
      title: "We could not find this page",
      text: "The link may be old or mistyped. These pages help you on:",
      courses: "All courses",
      finder: "Find my course",
    },
  },
  hi: {
    contact: {
      call: "कॉल",
      whatsapp: "WhatsApp",
      email: "ईमेल",
    },
    error: {
      title: "कुछ गड़बड़ हो गई",
      text: "यह पेज नहीं दिखाया जा सका। कृपया फिर से कोशिश करें। अगर ऐसा बार-बार हो, तो हमें कॉल या मैसेज करें:",
      retry: "फिर से कोशिश करें",
    },
    notFound: {
      title: "यह पेज नहीं मिला",
      text: "हो सकता है कि लिंक पुराना हो या गलत लिखा गया हो। आगे बढ़ने में ये पेज मदद करेंगे:",
      courses: "सभी कोर्स",
      finder: "अपना कोर्स खोजें",
    },
  },
};
