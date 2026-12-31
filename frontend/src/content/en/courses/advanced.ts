import { type CourseContent } from "../../types";

export const advanced: CourseContent = {
  name: "AI Advanced",
  shortName: "Advanced",
  audience: "For young adults ready to go deeper",
  tagline: "Explore advanced AI projects.",
  cardAction: "Explore course",
  summary:
    "Look inside modern AI. Study why models behave the way they do, design workflows with several steps and build intelligent agents.",
  recommendation:
    "Go deeper into model behavior, AI workflows, intelligent agents and advanced projects, at your own pace.",
  forWhom: [
    "Young adults who are ready for advanced concepts",
    "Learners who have finished AI Intermediate",
    "Students who are planning a larger AI project",
  ],
  prerequisites:
    "You are comfortable with the topics of AI Intermediate: images, language models and data.",
  goals: [
    "Understand why models behave the way they do",
    "Design AI workflows with several steps",
    "Build and test agents that use tools",
    "Plan and finish an advanced project",
  ],
  outline: [
    {
      title: "Deeper model behavior",
      text: "What shapes an answer, and how to test it instead of guessing.",
    },
    {
      title: "AI workflows",
      text: "Break a task into steps, connect them and check each one.",
    },
    {
      title: "Intelligent agents",
      text: "Models that plan, use tools and stop at the right moment.",
    },
    {
      title: "Advanced projects",
      text: "Plan, build and improve a larger project of your own.",
    },
  ],
  method: "Self-paced lessons and advanced projects, with an AI learning assistant.",
  faq: [
    {
      question: "Is this course right for me if I use AI tools every day?",
      answer:
        "Using tools is a good start. This course goes further, into how models behave and how agents are built. If computer vision, language models and data are new to you, begin with AI Intermediate.",
    },
    {
      question: "What is an intelligent agent?",
      answer:
        "An AI that works through a task in steps and uses tools, such as a calculator or a calendar, on the way. The activity on this page shows one at work.",
    },
    {
      question: "Do I have to follow a fixed schedule?",
      answer: "No. All three young-adult courses are self-paced.",
    },
  ],
  meta: {
    title: "AI Advanced: agents, workflows and advanced AI projects",
    description:
      "Model behavior, AI workflows, intelligent agents and advanced projects. A self-paced AI course for young adults who are ready to go deeper.",
  },
};
