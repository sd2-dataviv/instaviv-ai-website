import { type Content } from "../types";

/** The first six are shown on the home page. */
export const faq: Content["faq"] = {
  meta: {
    title: "Frequently asked questions",
    description:
      "Answers about coding, ages, fees, languages, certificates, self-paced learning and how to enroll at InstaViv AI.",
  },
  heading: {
    title: "Frequently asked questions",
    text: "Short answers to help you decide.",
  },
  more: "If your question is not here, call or message us. You do not need to fill in a form.",
  items: [
    {
      question: "Do I need to know coding?",
      answer: "Not for AI for Adults, which is completely no-code. For each course:",
      fact: "codingNeeded",
    },
    {
      question: "Which ages are the courses for?",
      answer:
        "There are three groups: children, young adults and college students, and adults. For each course:",
      fact: "age",
    },
    {
      question: "How much does a course cost?",
      answer:
        "Every course has its own fee. You can ask for it by phone or message, without filling in a form.",
      fact: "price",
    },
    {
      question: "In which language can I learn?",
      answer:
        "You choose your preferred language from those supported for your course. Tell us which one you would like and we will confirm it.",
      fact: "languages",
    },
    {
      question: "How do I get started?",
      answer:
        "Choose a course and send the short enrollment form. We contact you, answer your questions and explain the next steps.",
    },
    {
      question: "Are the courses live or self-paced?",
      answer:
        "The three young-adult courses are self-paced: there is no fixed cohort schedule to keep up with. For AI for Kids and AI for Adults, ask us how the lessons run.",
    },
    {
      question: "What is the AI learning assistant?",
      answer:
        "A chatbot that supports learners in the three young-adult courses. It explains ideas in other words and gives examples. It can make mistakes, so it does not replace a person for important questions.",
    },
    {
      question: "Can I try something before I decide?",
      answer:
        "Yes. Every course page has a small activity that runs in your browser. You do not need to sign up.",
    },
    {
      question: "Do I get a certificate?",
      answer: "We only promise what is confirmed. For each course:",
      fact: "certificate",
    },
    {
      question: "How long does a course take?",
      answer: "The young-adult courses are self-paced, so it also depends on you. For each course:",
      fact: "effort",
    },
    {
      question: "Who is behind InstaViv AI?",
      answer:
        "InstaViv AI is an educational brand backed by Dataviv Technologies, which also sets up AI labs at universities.",
    },
    {
      question: "What happens to my contact details?",
      answer:
        "We use them to answer your enquiry. They are never shown on this website. The privacy page explains what we store and for how long.",
    },
  ],
};
