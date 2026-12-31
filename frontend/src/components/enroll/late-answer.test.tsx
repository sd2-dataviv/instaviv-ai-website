import { screen, waitFor } from "@testing-library/react";
import { type UserEvent } from "@testing-library/user-event";
import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hi } from "@/content/hi";
import { track } from "@/lib/analytics";
import { mockApi } from "@/test/server";
import {
  aMoment,
  answerWith,
  enter,
  field,
  fillIn,
  openSite,
  stored,
  submitButton,
  texts,
} from "./enrollment.fixtures";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

const api = mockApi();
const { labels } = texts.form;
const hindi = hi.enroll.form;
const english = "/enroll?course=ai-beginner";
const leads = () => vi.mocked(track).mock.calls.filter(([name]) => name === "generate_lead").length;

/** Sends the English form. The first answer comes when the test says so, every other one at once. */
async function sendAndWait() {
  const answer = Promise.withResolvers<Response>();
  const received = answerWith(api, () => answer.promise, stored);
  const { user, visit } = openSite(english);
  await fillIn(user);
  await user.click(submitButton());
  await waitFor(() => expect(received).toHaveLength(1));
  async function answerArrives(response: Response) {
    answer.resolve(response);
    await aMoment();
  }
  return { user, visit, received, answerArrives };
}

/** The Hindi form already has the details. Only the consent is missing. */
async function sendInHindi(user: UserEvent) {
  await user.click(field(hindi.labels.consent));
  await user.click(screen.getByRole("button", { name: hindi.submit }));
  expect(await screen.findByText(hi.enroll.success.title)).toBeVisible();
}

describe("an answer that comes while the visitor is somewhere else", () => {
  beforeEach(() => vi.mocked(track).mockClear());

  it("confirms the enquiry afterwards", async () => {
    const { visit, answerArrives } = await sendAndWait();
    visit("/privacy");
    await answerArrives(stored());
    expect(leads()).toBe(1);
    visit(english);
    expect(screen.getByText(texts.success.title)).toBeVisible();
  });

  it("says afterwards that it has failed, and everything is still there", async () => {
    const { visit, answerArrives } = await sendAndWait();
    visit("/privacy");
    await answerArrives(HttpResponse.error());
    visit(english);
    expect(screen.getByText(texts.failure.connection)).toBeVisible();
    expect(field(labels.name)).toHaveValue("Asha Verma");
  });

  it("does not store or count twice what is sent again in the other language", async () => {
    const { user, visit, received, answerArrives } = await sendAndWait();
    visit("/hi/enroll?course=ai-beginner");
    await answerArrives(stored());
    expect(leads()).toBe(1);
    // The Hindi page does not know about it.
    await sendInHindi(user);
    expect(received).toHaveLength(2);
    expect(received[1]?.key).toBe(received[0]?.key);
    expect(leads()).toBe(1);
  });

  it("does not delete what was typed in the other language since", async () => {
    const { user, visit, answerArrives } = await sendAndWait();
    visit("/hi/enroll?course=ai-beginner");
    await enter(user, hindi.labels.name, " Rao");
    await answerArrives(stored());
    visit("/hi/privacy");
    visit("/hi/enroll?course=ai-beginner");
    expect(field(hindi.labels.name)).toHaveValue("Asha Verma Rao");

    visit(english);
    expect(screen.getByText(texts.success.title)).toBeVisible();
    await user.click(screen.getByRole("button", { name: texts.success.another }));
    expect(field(labels.name)).toHaveValue("Asha Verma Rao");
  });
});

describe("an answer that is not about what the form shows by then", () => {
  it("does not replace details that were changed since", async () => {
    const { user, visit, received, answerArrives } = await sendAndWait();
    visit("/hi/enroll?course=ai-beginner");
    await enter(user, hindi.labels.name, " Rao");
    visit(english);
    await answerArrives(stored());
    expect(field(labels.name)).toHaveValue("Asha Verma Rao");

    await user.click(field(labels.consent));
    await user.click(submitButton());
    expect(await screen.findByText(texts.success.title)).toBeVisible();
    expect(received[1]?.body.name).toBe("Asha Verma Rao");
    expect(received[1]?.key).not.toBe(received[0]?.key);
  });

  it.each(["before", "after"])(
    "does not say that it failed when it has arrived from the other language, %s its return",
    async (moment) => {
      const { user, visit, answerArrives } = await sendAndWait();
      visit("/hi/enroll?course=ai-beginner");
      if (moment === "before") await answerArrives(HttpResponse.error());
      await sendInHindi(user);
      visit(english);
      if (moment === "after") await answerArrives(HttpResponse.error());
      expect(field(labels.name)).toHaveValue("");
      expect(screen.queryByText(texts.failure.connection)).not.toBeInTheDocument();
    },
  );
});

describe("while the enquiry is being sent", () => {
  it("nobody can type a correction that would be lost", async () => {
    const { user, answerArrives } = await sendAndWait();
    for (const label of [labels.name, labels.phone, labels.email]) {
      const before = screen.getByLabelText<HTMLInputElement>(label).value;
      await user.type(field(label), "1");
      expect(field(label)).toHaveValue(before);
    }
    await answerArrives(HttpResponse.error());
    await user.type(field(labels.name), "1");
    expect(field(labels.name)).toHaveValue("Asha Verma1");
  });
});
