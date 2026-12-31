"use client";

import { type ReactNode, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { RadioCards } from "@/components/ui/radio-cards";
import { type FinderContent } from "@/content/types";
import { track } from "@/lib/analytics";
import { courseAudience, type CourseSlug } from "@/lib/courses";
import {
  familiarities,
  type Familiarity,
  type Learner,
  learners,
  needsFamiliarity,
  recommendCourse,
} from "@/lib/finder";
import { fill } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";

export interface FinderCourse {
  readonly name: string;
  readonly recommendation: string;
  readonly href: string;
  readonly art: ReactNode;
}

export function CourseFinder({
  content,
  courses,
  compareHref,
  allHref,
}: {
  content: FinderContent;
  courses: Record<CourseSlug, FinderCourse>;
  compareHref: string;
  allHref: string;
}) {
  const [learner, setLearner] = useState<Learner | null>(null);
  const [familiarity, setFamiliarity] = useState<Familiarity | null>(null);
  const slug = recommendCourse(learner, familiarity);
  const container = useKeepFocus<HTMLDivElement>(slug);
  /** Start and first result are reported once each, so that the two numbers can be compared. */
  const reported = useRef<"nothing" | "start" | "result">("nothing");

  function answer(who: Learner | null, howFamiliar: Familiarity | null) {
    setLearner(who);
    setFamiliarity(howFamiliar);
    if (reported.current === "nothing") {
      track("course_finder_start");
      reported.current = "start";
    }
    const course = recommendCourse(who, howFamiliar);
    if (course && reported.current === "start") {
      track("course_finder_complete", { course });
      reported.current = "result";
    }
  }

  function restart() {
    setLearner(null);
    setFamiliarity(null);
    reported.current = "nothing";
  }

  return (
    <div
      ref={container}
      className="grid gap-6 rounded-card border border-sand bg-white p-5 shadow-card sm:p-8 lg:grid-cols-2 lg:gap-8"
    >
      <div className="grid content-start gap-8">
        <RadioCards
          question={content.who.question}
          options={learners.map((value) => ({ value, label: content.who.answers[value] }))}
          value={learner}
          onChange={(who) => answer(who, familiarity)}
        />
        {needsFamiliarity(learner) && (
          <div className="animate-pop">
            <RadioCards
              question={content.familiarity.question}
              options={familiarities.map((value) => ({
                value,
                label: content.familiarity.answers[value],
              }))}
              value={familiarity}
              onChange={(howFamiliar) => answer(learner, howFamiliar)}
            />
          </div>
        )}
      </div>
      <div
        aria-live="polite"
        className="grid content-center rounded-2xl bg-mint p-6 text-center sm:p-8"
      >
        {slug ? (
          <Result
            key={slug}
            slug={slug}
            course={courses[slug]}
            content={content}
            compareHref={compareHref}
            allHref={allHref}
            onRestart={restart}
          />
        ) : (
          <p className="mx-auto max-w-xs text-lead font-semibold text-teal-strong">
            {content.prompt}
          </p>
        )}
      </div>
    </div>
  );
}

function Result({
  slug,
  course,
  content,
  compareHref,
  allHref,
  onRestart,
}: {
  slug: CourseSlug;
  course: FinderCourse;
  content: FinderContent;
  compareHref: string;
  allHref: string;
  onRestart: () => void;
}) {
  const isLevel = courseAudience[slug] === "young-adults";
  return (
    <div className="animate-pop">
      <p className="font-bold text-teal-strong">{content.result}</p>
      <div className="mx-auto mt-2 w-52">{course.art}</div>
      <p className="mt-2 text-title">{course.name}</p>
      <p className="mx-auto mt-3 max-w-sm">{course.recommendation}</p>
      <div className="mt-6 grid justify-center gap-2">
        <ButtonLink href={course.href} size="lg" arrow>
          {fill(content.view, { course: course.name })}
        </ButtonLink>
        <ButtonLink href={isLevel ? compareHref : allHref} variant="quiet">
          {isLevel ? content.compareLevels : content.seeAll}
        </ButtonLink>
        <Button variant="quiet" onClick={onRestart}>
          {content.again}
        </Button>
      </div>
    </div>
  );
}
