import { type FinderContent } from "../types";

export const finder: FinderContent = {
  meta: {
    title: "Find my course",
    description:
      "Answer one or two simple questions and find out which of the five InstaViv AI courses suits you or your child.",
  },
  heading: {
    title: "Find your AI course",
    text: "One or two questions, no sign-up.",
  },
  who: {
    question: "Who is learning?",
    answers: {
      child: "My child",
      "young-adult": "A young adult or college student",
      adult: "An adult or working professional",
    },
  },
  familiarity: {
    question: "How familiar are you with AI?",
    answers: {
      new: "Completely new to AI",
      basics: "I understand the basics",
      advanced: "Ready for advanced concepts",
    },
  },
  result: "Recommended learning path",
  view: "View {course} course",
  compareLevels: "Compare all young-adult courses",
  seeAll: "See all courses",
  again: "Start again",
  prompt: "Your recommendation appears here as soon as you have answered.",
};
