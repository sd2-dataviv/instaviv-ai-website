import { type ReactNode } from "react";

/** Common frame of the five activities. */
export function ActivityCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-card border border-sand bg-white p-5 shadow-card sm:p-8">
      <h3 className="text-heading">{title}</h3>
      <p className="mt-2 max-w-2xl text-muted">{intro}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

/** What there is to learn from the activity, with the button to start over. */
export function ActivityLesson({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="animate-pop rounded-2xl bg-mint p-5">
      <p className="font-semibold">{text}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}
