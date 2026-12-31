import { type AssistantContent } from "../types";

/** Scripted example, as section 5 of the proposal asks. Replace with a recording of the real one. */
export const assistant: AssistantContent = {
  name: "InstaViv AI Learning Assistant",
  label: "Example conversation, not a live chat",
  learner: "Learner",
  opening: {
    question: "Can you explain machine learning in simple words?",
    answer:
      "Imagine teaching a computer to recognize apples by showing it many pictures of apples. Over time, it learns patterns and can identify new apples. Would you like to try an example?",
  },
  followUps: [
    {
      question: "Yes, show me an example.",
      answer:
        "Think of three apples: all are round, and most are red or green. Now I show you something long and yellow. You know at once that it is not an apple, because it does not fit the pattern. A computer compares new things with its examples in much the same way.",
    },
    {
      question: "क्या आप इसे हिंदी में समझा सकते हैं?",
      answer:
        "ज़रूर। मान लीजिए आप कंप्यूटर को सेब की बहुत सारी तस्वीरें दिखाते हैं। धीरे-धीरे वह पहचानने लगता है कि सेब कैसा दिखता है, और फिर नई तस्वीर में भी सेब पहचान लेता है।",
      lang: "hi",
    },
    {
      question: "Can the computer get it wrong?",
      answer:
        "Yes. If it has only seen red apples, it may not recognize a green one. I can be wrong too, so please check important answers and ask a person when you are unsure.",
    },
  ],
  suggestions: "Tap a follow-up question",
  caution: "AI answers can be wrong. For important questions, talk to a person.",
  human: "Contact our team",
  again: "Start over",
};
