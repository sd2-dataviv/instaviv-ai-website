import { type Locale } from "@/i18n/config";

/** One idea in every language of the site. The same on all pages, so it is not part of the copy. */
export const languageSamples: Record<
  Locale,
  { readonly question: string; readonly answer: string }
> = {
  en: {
    question: "What is AI?",
    answer:
      "AI is a computer program that learns from examples, the way you once learned to recognize a mango.",
  },
  hi: {
    question: "AI क्या है?",
    answer:
      "AI एक कंप्यूटर प्रोग्राम है, जो उदाहरणों से सीखता है। ठीक वैसे ही, जैसे कभी आपने आम पहचानना सीखा था।",
  },
};
