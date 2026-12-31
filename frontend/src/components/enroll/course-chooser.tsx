"use client";

import { type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { type CourseSlug, courseSlugs } from "@/lib/courses";
import { type EnquiryCourse } from "@/lib/enquiry";

export interface EnrollCourse {
  readonly name: string;
  readonly audience: string;
  readonly art: ReactNode;
  /** Fee, suitability and topics, to be read before the form. */
  readonly summary: ReactNode;
  readonly activityHref: string;
}

/** For visitors who come without a course: the five courses, and a way out for the undecided. */
export function CourseChooser({
  title,
  notSure,
  courses,
  onChoose,
}: {
  title: string;
  notSure: string;
  courses: Record<CourseSlug, EnrollCourse>;
  onChoose: (course: EnquiryCourse) => void;
}) {
  const tile =
    "flex w-full items-center gap-4 rounded-card border-2 border-sand bg-white p-3 text-left transition-colors hover:border-purple hover:bg-lilac/40";
  return (
    <div>
      <h2 className="text-heading">{title}</h2>
      <ul className="mt-4 grid gap-3">
        {courseSlugs.map((slug) => {
          const { name, audience, art } = courses[slug];
          return (
            <li key={slug}>
              <button type="button" className={tile} onClick={() => onChoose(slug)}>
                <span className="w-20 shrink-0">{art}</span>
                <span>
                  <span className="block text-lead leading-snug font-bold">{name}</span>
                  <span className="block text-sm font-semibold text-teal-strong">{audience}</span>
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className={tile} onClick={() => onChoose("not-sure")}>
            <span className="grid h-12 w-20 shrink-0 place-items-center">
              <span className="grid size-11 place-items-center rounded-full bg-lilac text-purple">
                <Icon name="chat" />
              </span>
            </span>
            <span className="text-lead leading-snug font-bold">{notSure}</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
