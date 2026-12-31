import { screen, waitFor } from "@testing-library/react";
import { delay } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { track } from "@/lib/analytics";
import { rememberCampaign } from "@/lib/campaign";
import { apiProblem, mockApi } from "@/test/server";
import {
  answerWith,
  enter,
  field,
  fillIn,
  renderEnrollment,
  stored,
  submitButton,
  texts,
} from "./enrollment.fixtures";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

const api = mockApi();
const lead = () => vi.mocked(track).mock.calls.filter(([name]) => name === "generate_lead");

describe("enrollment", () => {
  beforeEach(() => {
    vi.mocked(track).mockClear();
    sessionStorage.clear();
  });

  it("sends the enquiry with course, language, consent and campaign, and confirms it", async () => {
    const received = answerWith(api, stored);
    rememberCampaign("?utm_source=instagram&utm_campaign=start");
    const user = renderEnrollment("?course=ai-beginner&fbclid=abc");
    await fillIn(user);
    await user.click(submitButton());

    const confirmation = await screen.findByRole("heading", { name: texts.success.title });
    expect(confirmation).toHaveFocus();
    expect(screen.getByText(/within 24 hours about AI Beginner/)).toBeInTheDocument();
    expect(received).toHaveLength(1);
    expect(received[0]?.key).toMatch(/^[\da-f-]{36}$/);
    expect(received[0]?.body).toEqual({
      name: "Asha Verma",
      phone: "+91 98765 43210",
      email: "asha@example.com",
      course: "ai-beginner",
      preferred_language: "hi",
      consent: true,
      consent_version: "2026-12-30",
      page: "http://localhost:3000/enroll",
      utm_source: "instagram",
      utm_campaign: "start",
      website: "",
    });
    expect(lead()).toEqual([["generate_lead", { course: "ai-beginner" }]]);
  });

  it("asks for a parent's details when the course is for a child, and for nothing else", () => {
    renderEnrollment("?course=ai-for-kids");
    expect(screen.getByText(texts.form.parentNote)).toBeInTheDocument();
    const boxes = screen.getAllByRole("textbox").map((box) => box.getAttribute("name"));
    expect(boxes).toEqual(["name", "phone", "email"]);
  });

  it("explains every missing field, focuses the first one and sends nothing", async () => {
    const received = answerWith(api, stored);
    const user = renderEnrollment("");
    await user.click(submitButton());

    for (const message of Object.values(texts.form.errors)) {
      expect(await screen.findByText(message)).toBeInTheDocument();
    }
    expect(screen.getByText(texts.form.errorSummary)).toBeInTheDocument();
    expect(field(texts.form.labels.course)).toHaveFocus();
    expect(field(texts.form.labels.phone)).toHaveAccessibleDescription(
      `${texts.form.hints.phone} ${texts.form.errors.phone}`,
    );
    expect(received).toHaveLength(0);
    expect(lead()).toEqual([]);
  });

  it("lets the visitor correct the fields in any order", async () => {
    const user = renderEnrollment();
    await user.click(submitButton());
    expect(await screen.findByText(texts.form.errors.phone)).toBeInTheDocument();
    expect(field(texts.form.labels.name)).toHaveFocus();
    await enter(user, texts.form.labels.phone, "+91 98765 43210");

    await waitFor(() =>
      expect(screen.queryByText(texts.form.errors.phone)).not.toBeInTheDocument(),
    );
    expect(screen.getByText(texts.form.errors.name)).toBeInTheDocument();
    expect(field(texts.form.labels.phone)).toHaveFocus();
  });

  it("explains a wrong field soon after the visitor leaves it", async () => {
    const user = renderEnrollment();
    await enter(user, texts.form.labels.email, "asha@");
    expect(screen.queryByText(texts.form.errors.email)).not.toBeInTheDocument();
    await user.tab();
    await delay(50);
    // Not at once: the message moves the form, and the finger may be on its way to the next field.
    expect(screen.queryByText(texts.form.errors.email)).not.toBeInTheDocument();
    expect(await screen.findByText(texts.form.errors.email)).toBeInTheDocument();
  });

  it("makes a new key when the visitor has changed something", async () => {
    const received = answerWith(api, () => apiProblem(503, "service_unavailable"), stored);
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByText(texts.failure.unavailable);
    await enter(user, texts.form.labels.name, " Rao");
    await user.click(submitButton());
    await screen.findByText(texts.success.title);
    expect(received[1]?.body.name).toBe("Asha Verma Rao");
    expect(received[1]?.key).not.toBe(received[0]?.key);
  });

  it("sends once when the button is pressed twice, and keeps the focus on it", async () => {
    const answer = Promise.withResolvers<Response>();
    const received = answerWith(api, () => answer.promise);
    const user = renderEnrollment();
    await fillIn(user);
    await user.dblClick(submitButton());
    const button = await screen.findByRole("button", { name: texts.form.sending });
    await waitFor(() => expect(received).toHaveLength(1));
    await user.click(button);
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName(texts.form.sending);
    answer.resolve(stored());
    await screen.findByText(texts.success.title);
    expect(received).toHaveLength(1);
    expect(lead()).toHaveLength(1);
  });

  it("starts with an empty form after an enquiry", async () => {
    answerWith(api, stored);
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    await user.click(await screen.findByRole("button", { name: texts.success.another }));
    expect(field(texts.form.labels.name)).toHaveValue("");
    expect(field(texts.form.labels.course)).toHaveValue("");
    expect(field("Hindi")).not.toBeChecked();
    expect(field(texts.form.labels.consent)).not.toBeChecked();
    expect(screen.getByRole("heading", { name: texts.chooseTitle })).toBeInTheDocument();
    // The pressed button is gone. The next thing to do is to choose a course.
    expect(screen.getByRole("button", { name: /^AI for Kids/ })).toHaveFocus();
  });

  it("sends the same details again as a new enquiry, for example for a second child", async () => {
    const received = answerWith(api, stored);
    const user = renderEnrollment("?course=ai-for-kids");
    await fillIn(user);
    await user.click(submitButton());
    await user.click(await screen.findByRole("button", { name: texts.success.another }));
    await user.selectOptions(field(texts.form.labels.course), "ai-for-kids");
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByText(texts.success.title);
    expect(received).toHaveLength(2);
    expect(received[1]?.body).toEqual(received[0]?.body);
    expect(received[1]?.key).not.toBe(received[0]?.key);
    expect(lead()).toHaveLength(2);
  });

  it("goes on with the course that was chosen after an enquiry", async () => {
    answerWith(api, stored);
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByText(texts.success.title);
    await user.click(screen.getByRole("button", { name: texts.change }));
    await user.click(screen.getByRole("button", { name: /^AI Advanced/ }));
    await user.click(screen.getByRole("button", { name: texts.success.another }));
    expect(field(texts.form.labels.course)).toHaveValue("ai-advanced");
    expect(field(texts.form.labels.name)).toHaveValue("");
    expect(field(texts.form.labels.name)).toHaveFocus();
  });

  it("hands over what a program typed into the hidden field", async () => {
    const received = answerWith(api, stored);
    const user = renderEnrollment();
    await fillIn(user);
    const trap = document.querySelector<HTMLInputElement>("input[name=subject]");
    trap!.value = "https://spam.example"; // The field is always there, hidden from people.
    await user.click(submitButton());
    await screen.findByText(texts.success.title);
    expect(received[0]?.body.website).toBe("https://spam.example");
  });
});
