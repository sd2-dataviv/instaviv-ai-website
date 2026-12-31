import { act, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { type SetupServer } from "msw/node";
import { Activity } from "react";
import { en } from "@/content/en";
import { hi } from "@/content/hi";
import { type Content } from "@/content/types";
import { type CourseSlug, courseSlugs } from "@/lib/courses";
import { forgetDraft, keyFor } from "@/lib/enquiry-draft";
import { goTo } from "@/test/navigation";
import { type EnrollCourse } from "./course-chooser";
import { Enrollment } from "./enrollment";

/** Helpers for the tests of the enrollment page. */
export const texts = en.enroll;

export function EnrollmentPage({ content = en }: { content?: Content }) {
  const courses = Object.fromEntries(
    courseSlugs.map((slug) => [
      slug,
      {
        name: content.courses[slug].name,
        audience: content.courses[slug].audience,
        art: null,
        summary: <p>Summary of {content.courses[slug].name}</p>,
        activityHref: `/courses/${slug}#activity`,
      },
    ]),
  ) as Record<CourseSlug, EnrollCourse>;
  return (
    <Enrollment
      content={content.enroll}
      courses={courses}
      finder={{ label: "Find my course", href: "/find-my-course" }}
      privacyHref="/privacy"
      contacts={<p>Other ways to reach us</p>}
    />
  );
}

/** Every test is a new visit: nothing has been typed yet, and the last enquiry was another one. */
export function startVisit(address: string) {
  forgetDraft();
  const other = { name: "Somebody else", phone: "+911111111111", email: "else@example.com" };
  keyFor({ ...other, course: "not-sure", language: "en", consent: true });
  goTo(address);
}

export function renderEnrollment(search = "?course=ai-beginner"): UserEvent {
  startVisit(`/enroll${search}`);
  render(<EnrollmentPage />);
  return userEvent.setup({ delay: null });
}

/** Next.js keeps the pages that a visitor has left. They stay in the document, but hidden. */
function Site({ visited }: { visited: readonly string[] }) {
  const mode = (path: string) => (visited.at(-1) === path ? "visible" : "hidden");
  return (
    <>
      {visited.includes("/enroll") && (
        <Activity mode={mode("/enroll")}>
          <EnrollmentPage />
        </Activity>
      )}
      {visited.includes("/hi/enroll") && (
        <Activity mode={mode("/hi/enroll")}>
          <EnrollmentPage content={hi} />
        </Activity>
      )}
    </>
  );
}

/** For visitors who go from page to page. `visit` leads to an address, as a link does. */
export function openSite(first: string) {
  startVisit(first);
  let visited = [window.location.pathname];
  const { rerender } = render(<Site visited={visited} />);
  const visit = (address: string) => {
    goTo(address);
    visited = [...visited, window.location.pathname];
    rerender(<Site visited={visited} />);
  };
  return { user: userEvent.setup({ delay: null }), visit };
}

/** For an answer that changes nothing one could wait for. */
export const aMoment = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

export const field = (label: string) => screen.getByLabelText(label);
export const submitButton = () => screen.getByRole("button", { name: texts.form.submit });

/** Pastes instead of typing letter by letter, which would only make the tests slow. */
export async function enter(user: UserEvent, label: string, text: string) {
  await user.click(field(label));
  await user.paste(text);
}

export async function fillIn(user: UserEvent) {
  await enter(user, texts.form.labels.name, "Asha Verma");
  await enter(user, texts.form.labels.phone, "+91 98765 43210");
  await enter(user, texts.form.labels.email, "asha@example.com");
  await user.click(field("Hindi"));
  await user.click(field(texts.form.labels.consent));
}

interface Received {
  readonly key: string | null;
  readonly body: Record<string, unknown>;
}

/** Answers one enquiry after the other, the last answer for all that follow. Returns what arrives. */
export function answerWith(
  api: SetupServer,
  ...answers: (() => Response | Promise<Response>)[]
): Received[] {
  const received: Received[] = [];
  api.use(
    http.post("/api/v1/enquiries", async ({ request }) => {
      received.push({
        key: request.headers.get("Idempotency-Key"),
        body: (await request.json()) as Record<string, unknown>,
      });
      const answer = answers[Math.min(received.length, answers.length) - 1];
      return answer ? answer() : HttpResponse.error();
    }),
  );
  return received;
}

export const stored = () =>
  HttpResponse.json(
    {
      id: "0b0e3a0e-8a5c-4b7e-9f0a-2d1c3b4a5f60",
      course: "ai-beginner",
      received_at: "2026-12-30T10:00:00Z",
    },
    { status: 201 },
  );
