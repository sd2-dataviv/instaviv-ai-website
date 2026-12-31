import { Button, ButtonLink } from "@/components/ui/button";
import { type EnrollContent } from "@/content/types";
import { type EnrollCourse } from "./course-chooser";

/** What the visitor enrolls in, to be read before the form. */
export function ChosenCourse({
  course,
  content,
  finder,
  onChange,
}: {
  /** Null when the visitor is not sure yet. */
  course: EnrollCourse | null;
  content: EnrollContent;
  finder: { readonly label: string; readonly href: string };
  onChange: () => void;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="font-semibold text-muted">{content.chosenTitle}</p>
        <Button variant="quiet" className="-mr-3 px-3" onClick={onChange}>
          {content.change}
        </Button>
      </div>
      {course ? (
        <>
          <div className="mt-2 flex items-center gap-5">
            <div className="w-32 shrink-0 sm:w-40">{course.art}</div>
            <div>
              <h2 className="text-title">{course.name}</h2>
              <p className="mt-1 font-semibold text-teal-strong">{course.audience}</p>
            </div>
          </div>
          {course.summary}
        </>
      ) : (
        <>
          <h2 className="mt-2 text-title">{content.notSure.label}</h2>
          <p className="mt-3 max-w-lg text-lead text-muted">{content.notSure.text}</p>
          <ButtonLink href={finder.href} variant="secondary" className="mt-5" arrow>
            {finder.label}
          </ButtonLink>
        </>
      )}
    </>
  );
}
