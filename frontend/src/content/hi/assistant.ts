import { type AssistantContent } from "../types";

/** Scripted example, as section 5 of the proposal asks. Replace with a recording of the real one. */
export const assistant: AssistantContent = {
  name: "InstaViv AI Learning Assistant",
  label: "यह बातचीत एक उदाहरण है, लाइव चैट नहीं",
  learner: "स्टूडेंट",
  opening: {
    question: "क्या आप मशीन लर्निंग को आसान शब्दों में समझा सकते हैं?",
    answer:
      "मान लीजिए कंप्यूटर को सेब पहचानना सिखाना है, और इसके लिए उसे सेब की ढेर सारी तस्वीरें दिखाई जाती हैं। धीरे-धीरे वह पैटर्न सीख लेता है और नए सेब भी पहचान सकता है। क्या एक उदाहरण आज़माकर देखें?",
  },
  followUps: [
    {
      question: "हाँ, एक उदाहरण दिखाइए।",
      answer:
        "तीन सेबों के बारे में सोचिए: सब गोल हैं, और ज़्यादातर लाल या हरे। अब मैं कोई लंबी, पीली चीज़ दिखाऊँ, तो तुरंत पता चल जाएगा कि वह सेब नहीं है, क्योंकि वह पैटर्न में नहीं बैठती। कंप्यूटर भी नई चीज़ों को अपने उदाहरणों से कुछ इसी तरह मिलाकर देखता है।",
    },
    {
      question: "Can you explain that in English?",
      answer:
        "Of course. Imagine you show a computer many pictures of apples. Bit by bit it learns what an apple looks like, and then it recognizes an apple in a new picture, too.",
      lang: "en",
    },
    {
      question: "क्या कंप्यूटर से गलती हो सकती है?",
      answer:
        "हाँ। अगर उसने सिर्फ़ लाल सेब देखे हैं, तो हो सकता है कि वह हरा सेब न पहचाने। गलती मुझसे भी हो सकती है, इसलिए ज़रूरी जवाब जाँच लें, और पक्का न हो, तो किसी इंसान से पूछें।",
    },
  ],
  suggestions: "आगे का कोई सवाल चुनें",
  caution: "AI के जवाब गलत हो सकते हैं। ज़रूरी सवालों के लिए किसी इंसान से बात करें।",
  human: "हमारी टीम से संपर्क करें",
  again: "फिर से शुरू करें",
};
