import { type CourseContent } from "../../types";

export const beginner: CourseContent = {
  name: "AI Beginner",
  shortName: "Beginner",
  audience: "For young adults new to AI",
  tagline: "Understand the basics at your pace.",
  cardAction: "Explore course",
  summary:
    "A friendly first step. Learn what AI and machine learning mean, notice them in everyday life and build small introductory projects.",
  recommendation:
    "Explore AI fundamentals through self-paced learning and get help from your AI learning assistant.",
  forWhom: [
    "Young adults and college students who are completely new to AI",
    "Anyone who hears about AI every day and wants to really understand it",
    "Learners who like to set their own speed",
  ],
  prerequisites: "None. Being completely new to AI is exactly where this course starts.",
  goals: [
    "Explain AI and machine learning in plain words",
    "Notice where AI is at work in everyday life",
    "Understand how a computer learns from examples",
    "Complete small introductory projects",
  ],
  outline: [
    {
      title: "What AI is, and what it is not",
      text: "Everyday examples, from maps to music suggestions.",
    },
    {
      title: "How machines learn",
      text: "Examples, patterns and predictions, explained step by step.",
    },
    {
      title: "AI in everyday life",
      text: "Where it helps, where it makes mistakes and why.",
    },
    {
      title: "Your first projects",
      text: "Put the ideas to work in small introductory projects.",
    },
  ],
  method: "Self-paced lessons and introductory projects, with an AI learning assistant.",
  faq: [
    {
      question: "Do I have to keep up with a class?",
      answer:
        "No. The course is self-paced. You move at your own speed instead of following a fixed cohort schedule.",
    },
    {
      question: "What happens when I get stuck?",
      answer:
        "You can ask the AI learning assistant that comes with the course for a simpler explanation or another example. It can make mistakes, so for important questions talk to our team.",
    },
    {
      question: "What comes after this course?",
      answer:
        "AI Intermediate continues from here with computer vision, language models, data and practical projects.",
    },
  ],
  meta: {
    title: "AI Beginner: understand the basics at your pace",
    description:
      "A self-paced introduction to AI and machine learning for young adults and college students, with everyday examples, small projects and an AI learning assistant.",
  },
};
