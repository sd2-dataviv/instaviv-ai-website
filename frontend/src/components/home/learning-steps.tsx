import { Icon, type IconName } from "@/components/ui/icon";
import { type Heading } from "@/content/types";
import { cx } from "@/lib/cx";

const looks: readonly { icon: IconName; className: string }[] = [
  { icon: "book", className: "bg-lilac text-purple" },
  { icon: "flask", className: "bg-mint text-teal-strong" },
  { icon: "chat", className: "bg-lilac text-purple" },
];

export function LearningSteps({ steps }: { steps: readonly Heading[] }) {
  return (
    <ol className="mt-12 grid gap-5 md:grid-cols-3 md:gap-8">
      {steps.map((step, index) => {
        const look = looks[index % looks.length];
        return (
          <li key={step.title} className="flex gap-4 md:flex-col">
            <span
              className={cx(
                "grid size-16 shrink-0 place-items-center rounded-2xl",
                look?.className,
              )}
            >
              <Icon name={look?.icon ?? "book"} className="size-8" />
            </span>
            <div>
              <h3 className="text-heading">
                <span className="text-teal-strong">{index + 1}.</span> {step.title}
              </h3>
              <p className="mt-2 text-muted">{step.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
