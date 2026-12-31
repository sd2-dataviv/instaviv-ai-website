"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { type AssistantContent } from "@/content/types";
import { cx } from "@/lib/cx";
import { useKeepFocus } from "@/lib/use-keep-focus";

/** A scripted conversation. It says so at the top and offers a person at the bottom. */
export function AssistantExample({
  content,
  avatar,
  contactHref,
}: {
  content: AssistantContent;
  avatar: ReactNode;
  contactHref: string;
}) {
  const [asked, setAsked] = useState<readonly number[]>([]);
  const controls = useKeepFocus<HTMLDivElement>(asked.length);
  const remaining = content.followUps
    .map((followUp, index) => ({ ...followUp, index }))
    .filter(({ index }) => !asked.includes(index));

  return (
    <div className="overflow-hidden rounded-card border border-sand bg-white shadow-lift">
      <div className="flex items-center gap-3 border-b border-sand bg-ivory px-5 py-4">
        <span className="size-10 shrink-0 rounded-full bg-white p-1.5 shadow-card">{avatar}</span>
        <div>
          <p className="leading-tight font-bold">{content.name}</p>
          <p className="mt-0.5 text-sm text-muted">{content.label}</p>
        </div>
      </div>
      <div className="grid gap-4 px-4 py-5 sm:px-5" aria-live="polite">
        <Exchange {...content.opening} content={content} />
        {asked.map((index) => {
          const followUp = content.followUps[index];
          return followUp && <Exchange key={index} {...followUp} content={content} />;
        })}
      </div>
      <div ref={controls} className="border-t border-sand px-4 py-4 sm:px-5">
        {remaining.length > 0 ? (
          <>
            <p className="text-sm font-semibold text-muted">{content.suggestions}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {remaining.map(({ question, index, lang }) => (
                <button
                  key={index}
                  type="button"
                  lang={lang}
                  onClick={() => setAsked((list) => [...list, index])}
                  className="min-h-11 rounded-full border-2 border-lilac-strong px-4 py-1.5 text-left font-semibold text-purple-strong transition-colors hover:border-purple hover:bg-lilac"
                >
                  {question}
                </button>
              ))}
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setAsked([])}
            className="min-h-11 font-semibold text-purple-strong underline underline-offset-4"
          >
            {content.again}
          </button>
        )}
        <p className="mt-4 text-sm text-muted">{content.caution}</p>
        <a
          href={contactHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-teal-strong underline underline-offset-4"
        >
          <Icon name="WhatsApp" />
          {content.human}
        </a>
      </div>
    </div>
  );
}

function Exchange({
  question,
  answer,
  lang,
  content,
}: {
  question: string;
  answer: string;
  lang?: string;
  content: AssistantContent;
}) {
  return (
    <>
      <Bubble speaker={content.learner} mine lang={lang}>
        {question}
      </Bubble>
      <Bubble speaker={content.name} lang={lang}>
        {answer}
      </Bubble>
    </>
  );
}

function Bubble({
  speaker,
  mine = false,
  lang,
  children,
}: {
  speaker: string;
  mine?: boolean;
  lang?: string;
  children: string;
}) {
  return (
    <div className={cx("animate-pop flex items-end gap-2", mine && "flex-row-reverse")}>
      {mine && (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-purple text-white">
          <Icon name="user" />
        </span>
      )}
      <p
        lang={lang}
        className={cx(
          "max-w-[85%] rounded-2xl px-4 py-3",
          mine ? "rounded-br-sm bg-lilac" : "rounded-bl-sm bg-mint",
        )}
      >
        <span className="sr-only">{speaker}: </span>
        {children}
      </p>
    </div>
  );
}
