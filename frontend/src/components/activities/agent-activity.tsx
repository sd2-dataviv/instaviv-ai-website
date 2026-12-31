"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { type AgentContent } from "@/content/types";
import {
  type AgentAction,
  type AgentStep,
  type AgentTool,
  type Findings,
  nextAction,
  tripPrices,
} from "@/lib/activities/agent";
import { fill, formatNumber } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";
import { ActivityCard, ActivityLesson } from "./activity-card";

const fewest = 8;
const most = 60;

/** Everything the texts can mention. Unknown values are never shown, because their step comes later. */
function values(students: number, known: Findings): Record<string, string> {
  const numbers = {
    students,
    seats: tripPrices.seats,
    bus: tripPrices.bus,
    entryPrice: tripPrices.entry,
    buses: known.buses ?? 0,
    transport: known.transport ?? 0,
    entry: known.entry ?? 0,
    total: known.total ?? 0,
  };
  return Object.fromEntries(
    Object.entries(numbers).map(([name, value]) => [name, formatNumber(value)]),
  );
}

export function AgentActivity({ content }: { content: AgentContent }) {
  const [students, setStudents] = useState(28);
  const [known, setKnown] = useState<Findings>({});
  const [done, setDone] = useState<readonly { step: AgentStep; tool: AgentTool }[]>([]);
  const [stopped, setStopped] = useState(false);
  const container = useKeepFocus<HTMLDivElement>(`${done.length} ${stopped}`);

  const action = stopped ? null : nextAction(students, known);
  const texts = values(students, known);

  function allow({ step, tool, run }: AgentAction) {
    setKnown(run());
    setDone((list) => [...list, { step, tool }]);
  }

  function restart() {
    setKnown({});
    setDone([]);
    setStopped(false);
  }

  return (
    <ActivityCard title={content.title} intro={content.intro}>
      <div className="rounded-2xl bg-ivory p-5">
        <p className="text-lead font-bold">{fill(content.task, texts)}</p>
        {done.length === 0 && !stopped && (
          <Students content={content} value={students} onChange={setStudents} />
        )}
      </div>
      <div ref={container} aria-live="polite" className="mt-5 grid gap-4">
        <ol className="grid gap-3">
          {done.map(({ step, tool }, index) => (
            <li key={step} className="animate-pop flex gap-4 rounded-2xl border border-sand p-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-teal-strong text-sm font-bold text-white">
                {index + 1}
              </span>
              <div>
                <p className="text-muted">{fill(content.steps[step].plan, texts)}</p>
                <p className="mt-1 font-bold">{fill(content.steps[step].result, texts)}</p>
                <ToolName tool={tool} content={content} />
              </div>
            </li>
          ))}
        </ol>
        {action && (
          <div className="rounded-2xl border-2 border-purple bg-lilac/50 p-5">
            <p className="text-sm font-semibold text-purple-strong">{content.proposal}</p>
            <p className="mt-1 text-lead font-bold">
              “{fill(content.steps[action.step].plan, texts)}”
            </p>
            <ToolName tool={action.tool} content={content} />
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={() => allow(action)}>{content.allow}</Button>
              <Button variant="secondary" onClick={() => setStopped(true)}>
                {content.stop}
              </Button>
            </div>
          </div>
        )}
        {!action && (
          <>
            <p className="animate-pop text-lead font-bold">
              {stopped ? content.stopped : fill(content.answer, texts)}
            </p>
            <ActivityLesson text={content.lesson}>
              <Button variant="secondary" onClick={restart}>
                {content.again}
              </Button>
            </ActivityLesson>
          </>
        )}
      </div>
    </ActivityCard>
  );
}

function ToolName({ tool, content }: { tool: AgentTool; content: AgentContent }) {
  return (
    <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-strong">
      <Icon name={tool === "prices" ? "rupee" : "calculator"} className="size-4" />
      {content.tools[tool]}
    </p>
  );
}

function Students({
  content,
  value,
  onChange,
}: {
  content: AgentContent;
  value: number;
  onChange: (value: number) => void;
}) {
  const button =
    "grid size-11 place-items-center rounded-full border-2 border-teal bg-white text-xl font-bold text-teal-strong transition-colors not-aria-disabled:hover:bg-mint aria-disabled:opacity-40";
  return (
    <div
      className="mt-3 flex flex-wrap items-center gap-3"
      role="group"
      aria-label={content.students}
    >
      <span>{content.students}</span>
      <button
        type="button"
        className={button}
        aria-label={content.fewer}
        aria-disabled={value <= fewest || undefined}
        onClick={() => onChange(Math.max(value - 4, fewest))}
      >
        −
      </button>
      <output className="w-8 text-center text-lead font-bold tabular-nums">{value}</output>
      <button
        type="button"
        className={button}
        aria-label={content.more}
        aria-disabled={value >= most || undefined}
        onClick={() => onChange(Math.min(value + 4, most))}
      >
        +
      </button>
    </div>
  );
}
