import { type CoursePageContent, type CoursesContent, type YoungAdultsContent } from "../types";

export const coursePage: CoursePageContent = {
  forWhom: "Who it is for",
  prerequisites: "What you need to know before",
  goals: "What you will work towards",
  goalsIntro: "The course is designed to help learners:",
  outline: "Course outline",
  outlineNote: "This is the planned outline. Ask us for the final syllabus before you decide.",
  method: "How you learn",
  activity: "Try a sample activity",
  activityText: "A small taste of the course. It runs in your browser and saves nothing.",
  faq: "Questions about this course",
  enrollIn: "Enroll in {course}",
  tryActivity: "Try an activity",
  closing: {
    title: "Is {course} the right one?",
    text: "Send an enquiry and we will answer your questions about the course. It does not commit you to anything.",
  },
  levels: "The three young-adult levels",
  thisLevel: "This course",
};

export const coursesPage: CoursesContent = {
  meta: {
    title: "AI courses for children, young adults and adults",
    description:
      "Compare five AI courses: AI for Kids, AI Beginner, AI Intermediate, AI Advanced and AI for Adults. See who each one is for and what it covers.",
  },
  heading: {
    title: "Five courses, one for every start",
    text: "You do not need to know any technical terms to choose. Start with who is learning.",
  },
  compare: {
    title: "Compare the courses",
    text: "What each course covers and what you need to know before you start.",
  },
  topics: "Topics",
  view: "View {course}",
};

export const youngAdults: YoungAdultsContent = {
  meta: {
    title: "AI for Young Adults: Beginner, Intermediate and Advanced",
    description:
      "Three self-paced AI courses for young adults and college students. Compare the levels and find the one that matches what you already know.",
  },
  heading: {
    title: "AI for Young Adults",
    text: "Three levels, from your very first question about AI to building your own agents. Start where you are.",
  },
  shared: {
    title: "In all three levels",
    text: "You learn at your own pace instead of following a fixed cohort schedule, and an AI learning assistant is there for your questions.",
  },
  compare: {
    title: "Which level is yours?",
    text: "Read the first line of each level and pick the one that sounds like you.",
  },
  rows: {
    start: "Start here if …",
    topics: "Topics",
    projects: "Projects",
  },
  startHere: {
    "ai-beginner": "you are completely new to AI.",
    "ai-intermediate": "you understand the basics of AI, for example from AI Beginner.",
    "ai-advanced":
      "you are comfortable with the topics of AI Intermediate: images, language models and data.",
  },
  projects: {
    "ai-beginner": "Introductory projects",
    "ai-intermediate": "Practical projects",
    "ai-advanced": "Advanced projects",
  },
};
