"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RadioCards } from "@/components/ui/radio-cards";
import { type PromptContent } from "@/content/types";
import {
  type PromptPart,
  promptParts,
  type PromptParts,
  promptSentences,
  promptText,
} from "@/lib/activities/prompt";
import { cx } from "@/lib/cx";
import { fill } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";
import { ActivityCard, ActivityLesson } from "./activity-card";

const colors: Record<PromptPart, string> = {
  request: "bg-lilac",
  detail: "bg-mint",
  tone: "bg-ivory",
  form: "bg-lilac-strong/60",
};

/** Position of the chosen answer, as the value of its radio button. */
type Choice = string | null;

const numbered = (options: readonly { readonly label: string }[]) =>
  options.map(({ label }, index) => ({ value: String(index), label }));

export function PromptActivity({ content }: { content: PromptContent }) {
  const [task, setTask] = useState<Choice>(null);
  const [withDetail, setWithDetail] = useState(false);
  const [tone, setTone] = useState<Choice>(null);
  const [form, setForm] = useState<Choice>(null);

  const chosen = task === null ? undefined : content.task.options[Number(task)];
  const parts: PromptParts = {
    request: chosen?.request ?? null,
    detail: chosen && withDetail ? chosen.detail : null,
    tone: tone === null ? null : (content.tone.options[Number(tone)]?.text ?? null),
    form: form === null ? null : (content.form.options[Number(form)]?.text ?? null),
  };
  const complete = promptParts.every((part) => parts[part] !== null);
  const container = useKeepFocus<HTMLDivElement>(complete);

  function restart() {
    setTask(null);
    setWithDetail(false);
    setTone(null);
    setForm(null);
  }

  return (
    <ActivityCard title={content.title} intro={content.intro}>
      <div ref={container} className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="grid content-start gap-7">
          <RadioCards
            question={content.task.question}
            options={numbered(content.task.options)}
            value={task}
            onChange={setTask}
          />
          {chosen && (
            <fieldset className="animate-pop">
              <legend className="text-heading">{content.detail.question}</legend>
              <label
                className={cx(
                  "mt-4 flex gap-3 rounded-control border-2 px-4 py-3 transition-colors",
                  withDetail ? "border-purple bg-lilac" : "border-sand hover:border-lilac-strong",
                )}
              >
                <input
                  type="checkbox"
                  checked={withDetail}
                  onChange={(event) => setWithDetail(event.target.checked)}
                  className="mt-0.5 size-5 shrink-0"
                />
                <span>
                  <span className="font-semibold">{content.detail.add}</span> {chosen.detail}
                </span>
              </label>
            </fieldset>
          )}
          {chosen && (
            <>
              <RadioCards
                question={content.tone.question}
                options={numbered(content.tone.options)}
                value={tone}
                onChange={setTone}
              />
              <RadioCards
                question={content.form.question}
                options={numbered(content.form.options)}
                value={form}
                onChange={setForm}
              />
            </>
          )}
        </div>
        <div className="grid content-start gap-4 lg:sticky lg:top-28">
          <Result content={content} parts={parts} />
          {complete && (
            <ActivityLesson text={content.lesson}>
              <Button variant="secondary" onClick={restart}>
                {content.again}
              </Button>
            </ActivityLesson>
          )}
        </div>
      </div>
    </ActivityCard>
  );
}

function Result({ content, parts }: { content: PromptContent; parts: PromptParts }) {
  const sentences = promptSentences(parts);
  const text = promptText(parts);
  // Remembers the text it belongs to, so the note disappears as soon as the prompt changes.
  const [copied, setCopied] = useState({ text: "", worked: false });

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ text, worked: true });
    } catch {
      // Some in-app browsers do not allow it or do not have a clipboard at all.
      setCopied({ text, worked: false });
    }
  }

  return (
    <div className="rounded-2xl border border-sand p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h4 className="font-bold">{content.result}</h4>
        <span className="flex items-center gap-2 text-sm font-semibold text-teal-strong">
          <span aria-hidden="true" className="flex gap-1">
            {promptParts.map((part) => (
              <span
                key={part}
                className={cx("h-2 w-6 rounded-full", parts[part] ? "bg-teal" : "bg-sand")}
              />
            ))}
          </span>
          {fill(content.strength, { count: sentences.length, total: promptParts.length })}
        </span>
      </div>
      <p aria-live="polite" className="mt-4 min-h-24 leading-loose">
        {!text && <span className="text-muted">{content.empty}</span>}
        {sentences.map(({ part, text: sentence }) => (
          <span key={part}>
            <span
              className={cx(
                "animate-pop rounded-md box-decoration-clone px-1.5 py-1",
                colors[part],
              )}
            >
              {sentence}
            </span>{" "}
          </span>
        ))}
      </p>
      <Button variant="secondary" className="mt-4" disabled={!text} onClick={() => void copy()}>
        {content.copy}
      </Button>
      <p role="status" className="mt-2 min-h-6 text-sm font-semibold text-teal-strong">
        {text && copied.text === text && (copied.worked ? content.copied : content.copyFailed)}
      </p>
      <p className="text-sm text-muted">{content.privacy}</p>
    </div>
  );
}
