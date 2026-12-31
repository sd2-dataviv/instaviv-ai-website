"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { type NextWordContent } from "@/content/types";
import {
  type Follower,
  fullStop,
  sentenceEnd,
  splitWords,
  trainWordModel,
} from "@/lib/activities/next-word";
import { fill } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";
import { ActivityCard, ActivityLesson } from "./activity-card";

const longestSentence = 14;
const suggestions = 4;

export function NextWordActivity({ content }: { content: NextWordContent }) {
  const model = useMemo(() => trainWordModel(content.story), [content.story]);
  const [words, setWords] = useState<readonly string[]>([content.firstWord]);
  const container = useKeepFocus<HTMLDivElement>(words.length);

  const last = words[words.length - 1] ?? content.firstWord;
  const followers = (model.get(last) ?? []).slice(0, suggestions);
  const [likeliest] = followers;
  const finished = last === sentenceEnd || words.length >= longestSentence || !likeliest;
  const add = (word: string) => setWords((list) => [...list, word]);

  return (
    <ActivityCard title={content.title} intro={content.intro}>
      <div className="grid gap-6 md:grid-cols-[1.35fr_1fr]">
        <div ref={container}>
          <p className="text-sm font-semibold text-teal-strong">{content.sentence}</p>
          <p
            aria-live="polite"
            className="mt-2 rounded-2xl bg-ivory px-5 py-4 text-lead font-bold first-letter:uppercase"
          >
            {words.filter((word) => word !== sentenceEnd).join(" ")}
            {finished ? fullStop(content.story) : " …"}
          </p>
          {finished ? (
            <div className="mt-5">
              <ActivityLesson text={content.lesson}>
                <Button variant="secondary" onClick={() => setWords([content.firstWord])}>
                  {content.again}
                </Button>
              </ActivityLesson>
            </div>
          ) : (
            <>
              <p className="mt-5 font-bold">{fill(content.question, { word: last })}</p>
              <ul className="mt-3 grid gap-2">
                {followers.map((follower) => (
                  <li key={follower.word}>
                    <Suggestion follower={follower} end={content.end} onPick={add} />
                  </li>
                ))}
              </ul>
              <Button variant="quiet" className="mt-2" onClick={() => add(likeliest.word)}>
                {content.auto}
              </Button>
            </>
          )}
        </div>
        <Story content={content} current={finished ? null : last} />
      </div>
    </ActivityCard>
  );
}

/** The bar shows how often the word came next. */
function Suggestion({
  follower,
  end,
  onPick,
}: {
  follower: Follower;
  end: string;
  onPick: (word: string) => void;
}) {
  const percent = Math.round(follower.share * 100);
  return (
    <button
      type="button"
      onClick={() => onPick(follower.word)}
      className="relative flex min-h-12 w-full items-center justify-between gap-4 overflow-hidden rounded-control border-2 border-lilac-strong bg-white px-4 text-left font-semibold transition-colors hover:border-purple"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-lilac"
        style={{ width: `${percent}%` }}
      />
      <span className="relative">
        {follower.word === sentenceEnd ? <em>{end}</em> : follower.word}
      </span>
      <span className="relative text-purple-strong tabular-nums">{percent}%</span>
    </button>
  );
}

/** Marks the current word, so visitors see where the suggestions come from. */
function Story({ content, current }: { content: NextWordContent; current: string | null }) {
  return (
    <div className="rounded-2xl border border-sand p-5">
      <h4 className="font-bold">{content.storyTitle}</h4>
      <p className="mt-2 leading-loose">
        {splitWords(content.story).map((piece, index) =>
          piece.toLowerCase() === current ? (
            <mark key={index} className="rounded bg-mint-strong px-1 text-charcoal">
              {piece}
            </mark>
          ) : (
            piece
          ),
        )}
      </p>
    </div>
  );
}
