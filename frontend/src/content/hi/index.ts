import { type Content } from "../types";
import { activities } from "./activities";
import { assistant } from "./assistant";
import { common } from "./common";
import { coursePage, coursesPage, youngAdults } from "./course-pages";
import { courses } from "./courses";
import { enroll } from "./enroll";
import { faq } from "./faq";
import { finder } from "./finder";
import { home } from "./home";
import { howItWorks } from "./how-it-works";
import { labs } from "./labs";
import { privacy } from "./privacy";

export const hi: Content = {
  common,
  home,
  courses,
  coursePage,
  coursesPage,
  youngAdults,
  finder,
  assistant,
  activities,
  howItWorks,
  labs,
  faq,
  enroll,
  privacy,
};
