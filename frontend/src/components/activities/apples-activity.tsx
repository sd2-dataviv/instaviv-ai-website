"use client";

import { useReducer } from "react";
import { Button } from "@/components/ui/button";
import { type ApplesContent } from "@/content/types";
import { type FruitName, fruits, teachingFruits, testFruits } from "@/lib/activities/fruits";
import { type Example, nearest } from "@/lib/activities/nearest";
import { cx } from "@/lib/cx";
import { fill } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";
import { ActivityCard, ActivityLesson } from "./activity-card";
import { FruitArt } from "./fruit-art";

interface State {
  /** Position in the teaching list, then in the test list. */
  readonly step: number;
  readonly examples: readonly Example<FruitName>[];
  readonly right: number;
}

type Action =
  | { type: "taught"; fruit: FruitName; label: boolean }
  | { type: "tested"; fruit: FruitName; wasRight: boolean }
  | { type: "restart" };

const start: State = { step: 0, examples: [], right: 0 };

function reducer(state: State, action: Action): State {
  if (action.type === "restart") return start;
  const { fruit } = action;
  const label = action.type === "taught" ? action.label : fruits[fruit].isApple;
  return {
    step: state.step + 1,
    examples: [...state.examples, { id: fruit, features: fruits[fruit].features, label }],
    right: state.right + (action.type === "tested" && action.wasRight ? 1 : 0),
  };
}

export function ApplesActivity({ content }: { content: ApplesContent }) {
  const [state, dispatch] = useReducer(reducer, start);
  const teaching = teachingFruits[state.step];
  const testIndex = state.step - teachingFruits.length;
  const testing = testFruits[testIndex];
  const container = useKeepFocus<HTMLDivElement>(state.step);

  return (
    <ActivityCard title={content.title} intro={content.intro}>
      <div className="grid gap-6 md:grid-cols-[1.35fr_1fr]">
        <div ref={container} aria-live="polite">
          {teaching && (
            <TeachStep
              fruit={teaching}
              step={state.step}
              content={content}
              onAnswer={(label) => dispatch({ type: "taught", fruit: teaching, label })}
            />
          )}
          {testing && (
            <TestStep
              fruit={testing}
              step={testIndex}
              examples={state.examples}
              content={content}
              onNext={(wasRight) => dispatch({ type: "tested", fruit: testing, wasRight })}
            />
          )}
          {!teaching && !testing && (
            <ActivityLesson
              text={`${fill(content.score, { right: state.right, total: testFruits.length })} ${content.lesson}`}
            >
              <Button variant="secondary" onClick={() => dispatch({ type: "restart" })}>
                {content.again}
              </Button>
            </ActivityLesson>
          )}
        </div>
        <Taught examples={state.examples} content={content} />
      </div>
    </ActivityCard>
  );
}

function Stage({ fruit, alt }: { fruit: FruitName; alt: string }) {
  return (
    <div className="grid place-items-center rounded-2xl bg-ivory py-4">
      <FruitArt key={fruit} fruit={fruit} alt={alt} className="animate-pop size-36" />
    </div>
  );
}

function TeachStep({
  fruit,
  step,
  content,
  onAnswer,
}: {
  fruit: FruitName;
  step: number;
  content: ApplesContent;
  onAnswer: (label: boolean) => void;
}) {
  return (
    <>
      <p className="mb-3 text-sm font-semibold text-teal-strong">
        {fill(content.progress, { current: step + 1, total: teachingFruits.length })}
      </p>
      <Stage fruit={fruit} alt={content.fruits[fruit]} />
      <p className="mt-4 text-lead font-bold">{content.question}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button onClick={() => onAnswer(true)}>{content.yes}</Button>
        <Button variant="secondary" onClick={() => onAnswer(false)}>
          {content.no}
        </Button>
      </div>
    </>
  );
}

function TestStep({
  fruit,
  step,
  examples,
  content,
  onNext,
}: {
  fruit: FruitName;
  step: number;
  examples: readonly Example<FruitName>[];
  content: ApplesContent;
  onNext: (wasRight: boolean) => void;
}) {
  const match = nearest(examples, fruits[fruit].features);
  const guess = match?.label ?? false;
  const wasRight = guess === fruits[fruit].isApple;
  return (
    <>
      <p className="mb-3 text-sm font-semibold text-teal-strong">
        {fill(content.testing, { current: step + 1, total: testFruits.length })}
      </p>
      <Stage fruit={fruit} alt={content.fruits[fruit]} />
      <p className="mt-4 text-lead font-bold">
        “{guess ? content.guessApple : content.guessOther}”
      </p>
      {match && <p>{fill(content.because, { fruit: content.fruits[match.id] })}</p>}
      <p className={cx("mt-2 font-semibold", wasRight ? "text-teal-strong" : "text-error")}>
        {wasRight ? content.correct : fill(content.wrong, { fruit: content.fruits[fruit] })}
      </p>
      {!wasRight && (
        <p>
          {fruit === "tomato" && `${content.tomatoNote} `}
          {content.learned}
        </p>
      )}
      <Button className="mt-4" arrow onClick={() => onNext(wasRight)}>
        {content.next}
      </Button>
    </>
  );
}

function Taught({
  examples,
  content,
}: {
  examples: readonly Example<FruitName>[];
  content: ApplesContent;
}) {
  return (
    <div className="rounded-2xl border border-sand p-4">
      <h4 className="font-bold">{content.examples}</h4>
      {examples.length === 0 && <p className="mt-2 text-muted">{content.examplesEmpty}</p>}
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {examples.map(({ id, label }) => (
          <li
            key={id}
            className={cx(
              "flex items-center gap-2 rounded-xl p-2 text-sm leading-tight",
              label ? "bg-mint" : "bg-ivory",
            )}
          >
            <FruitArt fruit={id} alt="" className="size-9 shrink-0" />
            <span>
              <span className="sr-only">{content.fruits[id]}: </span>
              {label ? content.labelApple : content.labelOther}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
