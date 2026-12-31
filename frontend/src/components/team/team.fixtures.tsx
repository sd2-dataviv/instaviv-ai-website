import { act, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { team } from "@/content/team";
import { type Enquiry, type EnquiryList, type TeamMember } from "@/lib/api/team";
import { randomId } from "@/lib/id";
import { apiProblem } from "@/test/server";
import { TeamApp } from "./team-app";

/** Helpers for the tests of the team page. */
export const member: TeamMember = { full_name: "Ravi Kumar", email: "ravi@example.com" };

export function enquiry(values: Partial<Enquiry> = {}): Enquiry {
  return {
    id: randomId(),
    name: "Asha Verma",
    phone: "+919876543210",
    email: "asha@example.com",
    course: "ai-beginner",
    preferred_language: "hi",
    status: "new",
    status_changed_at: null,
    status_changed_by: null,
    page: "https://enroll.example.com/enroll",
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    utm_term: null,
    utm_content: null,
    received_at: "2026-12-30T15:35:00Z",
    ...values,
  };
}

export function page(items: Enquiry[], rest: Partial<EnquiryList> = {}): Response {
  const newOnes = items.filter(({ status }) => status === "new").length;
  return HttpResponse.json({ items, next_cursor: null, new_count: newOnes, ...rest });
}

export const signedIn = http.get("/api/v1/sessions/current", () => HttpResponse.json(member));
export const signedOut = http.get("/api/v1/sessions/current", () =>
  apiProblem(401, "unauthenticated"),
);
/** The API accepts every sign-in and every sign-out. */
export const signInAndOut = [
  http.post("/api/v1/sessions", () => HttpResponse.json(member)),
  http.delete("/api/v1/sessions/current", () => new HttpResponse(null, { status: 204 })),
];
export const listOf = (...items: Enquiry[]) => http.get("/api/v1/enquiries", () => page(items));

export function openTeamPage(): UserEvent {
  render(<TeamApp />);
  return userEvent.setup({ delay: null });
}

/** Fills in the sign-in form and sends it. */
export async function signIn(user: UserEvent) {
  const { email, password, submit } = team.signIn;
  await user.type(await screen.findByLabelText(email), " ravi@example.com ");
  await user.type(screen.getByLabelText(password), "four random words here");
  await user.click(screen.getByRole("button", { name: submit }));
}

/** The member has looked at another tab and returns. */
export function comeBack() {
  act(() => void window.dispatchEvent(new Event("visibilitychange")));
}

export const statusOf = (name: string) =>
  screen.findByRole<HTMLSelectElement>("combobox", { name: `Status of ${name}` });
