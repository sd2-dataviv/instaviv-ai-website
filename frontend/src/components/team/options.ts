import { team } from "@/content/team";
import { type Course, type EnquiryStatus } from "@/lib/api/team";

// `Object.keys` forgets the type of the keys. The content file guarantees that it is right.
export const statuses = Object.keys(team.statuses) as EnquiryStatus[];
export const courses = Object.keys(team.courses) as Course[];
