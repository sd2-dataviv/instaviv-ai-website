import { type ComponentType } from "react";
import { type CourseSlug } from "@/lib/courses";
import { AdultsArt } from "./adults-art";
import { AdvancedArt } from "./advanced-art";
import { BeginnerArt } from "./beginner-art";
import { IntermediateArt } from "./intermediate-art";
import { KidsArt } from "./kids-art";

const art: Record<CourseSlug, ComponentType<{ className?: string }>> = {
  "ai-for-kids": KidsArt,
  "ai-beginner": BeginnerArt,
  "ai-intermediate": IntermediateArt,
  "ai-advanced": AdvancedArt,
  "ai-for-adults": AdultsArt,
};

export function CourseArt({ course, className }: { course: CourseSlug; className?: string }) {
  const Art = art[course];
  return <Art className={className} />;
}
