import { type CoursePageContent, type CoursesContent, type YoungAdultsContent } from "../types";

export const coursePage: CoursePageContent = {
  forWhom: "यह किसके लिए है",
  prerequisites: "पहले से क्या आना चाहिए",
  goals: "कोर्स के लक्ष्य",
  goalsIntro: "यह कोर्स इन बातों में मदद के लिए बनाया गया है:",
  outline: "कोर्स की रूपरेखा",
  outlineNote: "यह अभी प्रस्तावित रूपरेखा है। फ़ैसला करने से पहले हमसे पक्का सिलेबस माँग लें।",
  method: "सीखने का तरीका",
  activity: "एक एक्टिविटी आज़माकर देखें",
  activityText: "कोर्स की एक छोटी-सी झलक। यह आपके ब्राउज़र में चलती है और कुछ भी सेव नहीं करती।",
  faq: "इस कोर्स के बारे में सवाल",
  enrollIn: "{course} में दाखिला लें",
  tryActivity: "एक्टिविटी आज़माएँ",
  closing: {
    title: "क्या {course} सही रहेगा?",
    text: "पूछताछ भेजें, हम कोर्स के बारे में आपके सवालों के जवाब देंगे। इससे आप पर कोई बंधन नहीं होगा।",
  },
  levels: "युवाओं के लिए तीन स्तर",
  thisLevel: "यही कोर्स",
};

export const coursesPage: CoursesContent = {
  meta: {
    title: "बच्चों, युवाओं और बड़ों के लिए AI कोर्स",
    description:
      "पाँच AI कोर्स की तुलना करें: AI for Kids, AI Beginner, AI Intermediate, AI Advanced और AI for Adults। देखें कि कौन-सा कोर्स किसके लिए है और उसमें क्या है।",
  },
  heading: {
    title: "पाँच कोर्स, हर शुरुआत के लिए एक",
    text: "चुनने के लिए कोई तकनीकी शब्द जानना ज़रूरी नहीं। पहले यह देखें कि सीखना किसे है।",
  },
  compare: {
    title: "कोर्स की तुलना करें",
    text: "हर कोर्स में क्या है और शुरू करने से पहले क्या आना चाहिए।",
  },
  topics: "विषय",
  view: "{course} देखें",
};

export const youngAdults: YoungAdultsContent = {
  meta: {
    title: "युवाओं के लिए AI: Beginner, Intermediate और Advanced",
    description:
      "युवाओं और कॉलेज स्टूडेंट्स के लिए तीन AI कोर्स, अपनी रफ़्तार से सीखने के लिए। स्तरों की तुलना करें और वह चुनें जो आपकी अब तक की जानकारी से मेल खाता हो।",
  },
  heading: {
    title: "AI for Young Adults",
    text: "युवाओं के लिए तीन स्तर, AI के बारे में पहले सवाल से लेकर अपना एजेंट बनाने तक। जहाँ आप हैं, वहीं से शुरू करें।",
  },
  shared: {
    title: "तीनों स्तरों में",
    text: "सीखना अपनी रफ़्तार से होता है, किसी तय बैच के टाइम-टेबल से नहीं, और सवालों के लिए AI लर्निंग असिस्टेंट साथ रहता है।",
  },
  compare: {
    title: "आपका स्तर कौन-सा है?",
    text: "हर स्तर की पहली पंक्ति पढ़ें और वह चुनें जो आप पर सही बैठती हो।",
  },
  rows: {
    start: "यहाँ से शुरू करें, अगर …",
    topics: "विषय",
    projects: "प्रोजेक्ट",
  },
  startHere: {
    "ai-beginner": "AI आपके लिए बिल्कुल नया है।",
    "ai-intermediate": "आपको AI की बुनियादी बातें पता हैं, जैसे AI Beginner से।",
    "ai-advanced": "AI Intermediate के विषय, यानी तस्वीरें, लैंग्वेज मॉडल और डेटा, आपको अच्छी तरह आते हैं।",
  },
  projects: {
    "ai-beginner": "शुरुआती प्रोजेक्ट",
    "ai-intermediate": "प्रैक्टिकल प्रोजेक्ट",
    "ai-advanced": "एडवांस्ड प्रोजेक्ट",
  },
};
