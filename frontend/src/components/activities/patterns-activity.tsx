"use client";

import { useReducer } from "react";
import { Button } from "@/components/ui/button";
import { type PatternsContent } from "@/content/types";
import { puzzles, type ShapeName } from "@/lib/activities/patterns";
import { cx } from "@/lib/cx";
import { fill } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";
import { ActivityCard, ActivityLesson } from "./activity-card";
import { ShapeArt } from "./shape-art";

interface State {
  readonly index: number;
  readonly tried: readonly ShapeName[];
}

type Action = { type: "pick"; shape: ShapeName } | { type: "next" } | { type: "restart" };

const start: State = { index: 0, tried: [] };

function reducer(state: State, action: Action): State {
  if (action.type === "restart") return start;
  if (action.type === "next") return { index: state.index + 1, tried: [] };
  if (state.tried.includes(action.shape)) return state;
  return { ...state, tried: [...state.tried, action.shape] };
}

export function PatternsActivity({ content }: { content: PatternsContent }) {
  const [{ index, tried }, dispatch] = useReducer(reducer, start);
  const puzzle = puzzles[index];
  const solved = puzzle !== undefined && tried.includes(puzzle.answer);
  const container = useKeepFocus<HTMLDivElement>(`${index} ${solved}`);

  return (
    <ActivityCard title={content.title} intro={content.intro}>
      <div ref={container} aria-live="polite">
        {puzzle ? (
          <>
            <p className="text-sm font-semibold text-teal-strong">
              {fill(content.progress, { current: index + 1, total: puzzles.length })}
            </p>
            <ol className="mt-3 flex items-center justify-center gap-1.5 rounded-2xl bg-ivory p-3 sm:gap-4 sm:p-6">
              {puzzle.row.map((shape, place) => (
                <li key={place} className="max-w-24 min-w-0 flex-1">
                  <ShapeArt shape={shape} alt={content.shapes[shape]} className="w-full" />
                </li>
              ))}
              <li className="max-w-24 min-w-0 flex-1">
                {solved ? (
                  <ShapeArt
                    shape={puzzle.answer}
                    alt={content.shapes[puzzle.answer]}
                    className="animate-pop w-full"
                  />
                ) : (
                  <span className="grid aspect-square place-items-center rounded-lg border-2 border-dashed border-purple text-lead font-bold text-purple sm:rounded-2xl">
                    <span aria-hidden="true">?</span>
                    <span className="sr-only">{content.missing}</span>
                  </span>
                )}
              </li>
            </ol>
            {solved ? (
              <div className="animate-pop mt-6">
                <p className="text-lead font-bold text-teal-strong">{content.right}</p>
                <Button className="mt-3" arrow onClick={() => dispatch({ type: "next" })}>
                  {content.next}
                </Button>
              </div>
            ) : (
              <>
                <p className="mt-6 text-lead font-bold">{content.question}</p>
                <div className="mt-3 flex gap-3">
                  {puzzle.options.map((shape) => (
                    <button
                      key={shape}
                      type="button"
                      // Not `disabled`, or the keyboard would lose its place.
                      aria-disabled={tried.includes(shape) || undefined}
                      onClick={() => dispatch({ type: "pick", shape })}
                      className={cx(
                        "w-24 rounded-2xl border-2 border-lilac-strong bg-white p-3 transition-colors sm:w-28",
                        "not-aria-disabled:hover:border-purple not-aria-disabled:hover:bg-lilac aria-disabled:opacity-35",
                      )}
                    >
                      <ShapeArt shape={shape} alt={content.shapes[shape]} className="w-full" />
                    </button>
                  ))}
                </div>
                <p className="mt-3 min-h-7 font-semibold text-error">
                  {tried.length > 0 && content.wrong}
                </p>
              </>
            )}
          </>
        ) : (
          <ActivityLesson text={content.lesson}>
            <Button variant="secondary" onClick={() => dispatch({ type: "restart" })}>
              {content.again}
            </Button>
          </ActivityLesson>
        )}
      </div>
    </ActivityCard>
  );
}
