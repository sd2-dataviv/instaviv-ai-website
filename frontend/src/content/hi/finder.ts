import { type FinderContent } from "../types";

export const finder: FinderContent = {
  meta: {
    title: "अपना कोर्स खोजें",
    description:
      "एक-दो आसान सवालों के जवाब दें और जानें कि InstaViv AI के पाँच कोर्स में से कौन-सा आपके या आपके बच्चे के लिए सही है।",
  },
  heading: {
    title: "अपना AI कोर्स खोजें",
    text: "बस एक-दो सवाल, कोई साइन-अप नहीं।",
  },
  who: {
    question: "सीखना किसे है?",
    answers: {
      child: "मेरे बच्चे को",
      "young-adult": "किसी युवा या कॉलेज स्टूडेंट को",
      adult: "किसी बड़े या नौकरीपेशा व्यक्ति को",
    },
  },
  familiarity: {
    question: "AI के बारे में कितना पता है?",
    answers: {
      new: "AI बिल्कुल नया है",
      basics: "बुनियादी बातें पता हैं",
      advanced: "एडवांस्ड बातों के लिए तैयार",
    },
  },
  result: "आपके लिए सुझाया गया कोर्स",
  view: "{course} कोर्स देखें",
  compareLevels: "युवाओं के सभी कोर्स की तुलना करें",
  seeAll: "सभी कोर्स देखें",
  again: "फिर से शुरू करें",
  prompt: "जवाब देते ही आपके लिए सुझाव यहाँ दिखेगा।",
};
