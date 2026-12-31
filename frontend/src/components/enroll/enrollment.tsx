"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type EnrollContent } from "@/content/types";
import { track } from "@/lib/analytics";
import { type CourseSlug, courseSlugs, isCourseSlug } from "@/lib/courses";
import {
  type EnquiryCourse,
  type EnquiryInput,
  type EnquiryValues,
  isEnquiryCourse,
} from "@/lib/enquiry";
import { emptyForm, forgetDraft, isDraft, noCourse } from "@/lib/enquiry-draft";
import { fill } from "@/lib/text";
import { useKeepFocus } from "@/lib/use-keep-focus";
import { ChosenCourse } from "./chosen-course";
import { CourseChooser, type EnrollCourse } from "./course-chooser";
import { EnquiryForm } from "./enquiry-form";
import { EnquirySent } from "./enquiry-sent";
import { sendEnquiry } from "./send-enquiry";
import { useDraftForm } from "./use-draft-form";
import { useLinkedCourse } from "./use-linked-course";

interface EnrollmentProps {
  content: EnrollContent;
  courses: Record<CourseSlug, EnrollCourse>;
  finder: { readonly label: string; readonly href: string };
  privacyHref: string;
  contacts: ReactNode;
}

export function Enrollment(props: EnrollmentProps) {
  const linkedCourse = useLinkedCourse();
  // A link to another course starts again at the first step.
  return <EnrollmentSteps key={linkedCourse} linkedCourse={linkedCourse} {...props} />;
}

function EnrollmentSteps({
  linkedCourse,
  content,
  courses,
  finder,
  privacyHref,
  contacts,
}: EnrollmentProps & { linkedCourse: EnquiryInput["course"] }) {
  const { form, course } = useDraftForm(linkedCourse);
  const [sentFor, setSentFor] = useState<EnquiryCourse | null>(null);
  // Next.js keeps the page when the visitor leaves it. The confirmation has been read by then.
  useLayoutEffect(() => () => setSentFor(null), []);

  async function send(values: EnquiryValues, website: string) {
    const typed = form.getValues();
    const outcome = await sendEnquiry(values, website);
    // The visitor has left, changed the details elsewhere and come back. This is not about them.
    if (!form.formState.isSubmitting) return;
    if (outcome.kind === "refused") {
      outcome.fields.forEach((field) => form.setError(field, { type: "api" }));
    } else if (outcome.kind === "failed") {
      // Goes when the form is sent again, or emptied because it was sent in the other language.
      form.setError("root", { type: outcome.failure });
    } else {
      // What was typed in the other language since then has not been sent.
      const isAllSent = isDraft(typed);
      form.reset(emptyForm(values.course));
      if (isAllSent) forgetDraft();
      setSentFor(values.course);
    }
  }
  useSelectedCourseEvent(course);

  const isChosen = isEnquiryCourse(course);
  const courseStep = useKeepFocus<HTMLElement>(isChosen);
  const formStep = useKeepFocus<HTMLElement>(sentFor);

  const choose = (next: EnquiryInput["course"]) =>
    form.setValue("course", next, { shouldValidate: next !== noCourse });
  const startAnother = () => {
    const next = form.getValues();
    // A course that was chosen after sending is the one that the next enquiry is about.
    form.reset({ ...next, course: next.course === sentFor ? noCourse : next.course });
    setSentFor(null);
  };
  const names = Object.fromEntries(courseSlugs.map((slug) => [slug, courses[slug].name])) as Record<
    CourseSlug,
    string
  >;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-12">
      <section ref={courseStep}>
        <p role="status" className="sr-only">
          {isChosen &&
            `${content.chosenTitle}: ${isCourseSlug(course) ? names[course] : content.notSure.label}`}
        </p>
        {isChosen ? (
          <ChosenCourse
            course={isCourseSlug(course) ? courses[course] : null}
            content={content}
            finder={finder}
            onChange={() => choose(noCourse)}
          />
        ) : (
          <CourseChooser
            title={content.chooseTitle}
            notSure={content.notSure.label}
            courses={courses}
            onChoose={choose}
          />
        )}
      </section>
      <section
        ref={formStep}
        className="rounded-card border border-sand bg-white p-5 shadow-card sm:p-8"
      >
        {sentFor ? (
          <EnquirySent
            title={content.success.title}
            text={
              isCourseSlug(sentFor)
                ? fill(content.success.text, { course: names[sentFor] })
                : content.success.notSureText
            }
            activity={
              isCourseSlug(sentFor)
                ? { label: content.success.activity, href: courses[sentFor].activityHref }
                : finder
            }
            another={content.success.another}
            onAnother={startAnother}
          />
        ) : (
          <>
            <h2 className="mb-5 text-heading">{content.form.title}</h2>
            <EnquiryForm
              form={form}
              content={content}
              courseNames={names}
              privacyHref={privacyHref}
              contacts={contacts}
              onSend={send}
            />
          </>
        )}
      </section>
    </div>
  );
}

/** Reports each course a visitor looks at here, once in a row. */
function useSelectedCourseEvent(course: EnquiryInput["course"]) {
  const reported = useRef<EnquiryInput["course"]>(noCourse);
  useEffect(() => {
    if (reported.current === course) return;
    reported.current = course;
    if (course !== noCourse) track("select_course", { course });
  }, [course]);
}
