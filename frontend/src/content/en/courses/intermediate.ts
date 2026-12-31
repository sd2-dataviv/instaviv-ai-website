import { type CourseContent } from "../../types";

export const intermediate: CourseContent = {
  name: "AI Intermediate",
  shortName: "Intermediate",
  audience: "For young adults who know the basics",
  tagline: "Explore practical AI applications.",
  cardAction: "Explore course",
  summary:
    "Move from understanding AI to using it. Find out how computers see, how language models write and what good data does, in practical projects.",
  recommendation:
    "Go from the basics to practical applications: images, language models, data and projects, at your own pace.",
  forWhom: [
    "Young adults who understand the basics of AI",
    "Learners who have finished AI Beginner",
    "Students who want to try AI on real, practical problems",
  ],
  prerequisites: "You understand the basics of AI, for example from AI Beginner.",
  goals: [
    "Understand how computers recognize what is in a picture",
    "Know how large language models produce text, and where they fail",
    "Work with data and see why its quality matters",
    "Build practical projects that use AI",
  ],
  outline: [
    {
      title: "How computers see",
      text: "Computer vision: from pixels to “this is a leaf”.",
    },
    {
      title: "How language models write",
      text: "Large language models (LLMs), explained one next word at a time.",
    },
    {
      title: "Working with data",
      text: "Collect it, clean it and question it before you trust it.",
    },
    {
      title: "Practical applications and projects",
      text: "Choose a problem and build something useful for it.",
    },
  ],
  method: "Self-paced lessons and practical projects, with an AI learning assistant.",
  faq: [
    {
      question: "How do I know whether I am ready?",
      answer:
        "If you can explain in a few words what machine learning is, you are probably ready. If not, start with AI Beginner. The course finder helps you decide.",
    },
    {
      question: "Do I have to follow a fixed schedule?",
      answer: "No. All three young-adult courses are self-paced.",
    },
    {
      question: "What comes after this course?",
      answer:
        "AI Advanced looks deeper into how models behave and moves on to workflows, intelligent agents and larger projects.",
    },
  ],
  meta: {
    title: "AI Intermediate: explore practical AI applications",
    description:
      "Computer vision, large language models, data and practical projects. A self-paced AI course for young adults who already know the basics.",
  },
};
