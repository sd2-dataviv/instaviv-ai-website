import { screen } from "@testing-library/react";
import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hi } from "@/content/hi";
import { track } from "@/lib/analytics";
import { mockApi } from "@/test/server";
import {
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
const events = (wanted: string) =>
  vi.mocked(track).mock.calls.filter(([name]) => name === wanted).length;

describe("leaving the form", () => {
  beforeEach(() => vi.mocked(track).mockClear());

  it("loses nothing while the visitor reads the privacy notice", async () => {
    const { user, visit } = openSite("/enroll?course=ai-beginner");
    await user.selectOptions(field(labels.course), "ai-advanced");
    await fillIn(user);
    visit("/privacy");
    visit("/enroll?course=ai-beginner");

    expect(field(labels.course)).toHaveValue("ai-advanced");
    expect(field(labels.name)).toHaveValue("Asha Verma");
    expect(field(labels.phone)).toHaveValue("+91 98765 43210");
    expect(field("Hindi")).toBeChecked();
    expect(field(labels.consent)).toBeChecked();
    expect(events("select_course")).toBe(2);
  });

  it.each(["/enroll", "/enroll?course=ai-for-kids"])(
    "leads to a clean form after an enquiry, at %s",
    async (address) => {
      answerWith(api, stored);
      const { user, visit } = openSite(address);
      await user.selectOptions(field(labels.course), "ai-for-kids");
      await fillIn(user);
      // Phones add a space after a word. It is not sent.
      await enter(user, labels.name, " ");
      await user.click(submitButton());
      expect(await screen.findByText(texts.success.title)).toBeVisible();
      visit("/");
      visit(address);

      expect(screen.queryByText(texts.success.title)).not.toBeInTheDocument();
      expect(field(labels.name)).toBeVisible();
      expect(field(labels.name)).toHaveValue("");
      // The course of the link, in the list and next to the form.
      const linked = address.includes("?") ? "ai-for-kids" : "";
      expect(field(labels.course)).toHaveValue(linked);
      expect(screen.getByRole("status").textContent).toBe(linked && "Your course: AI for Kids");
      expect(field(labels.consent)).not.toBeChecked();
      // The keyboard of a phone would open.
      expect(field(labels.name)).not.toHaveFocus();
    },
  );

  it("also after another course was chosen beside the confirmation", async () => {
    answerWith(api, stored);
    const { user, visit } = openSite("/enroll?course=ai-beginner");
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByText(texts.success.title);
    await user.click(screen.getByRole("button", { name: texts.change }));
    visit("/");
    visit("/enroll?course=ai-beginner");
    expect(field(labels.name)).toHaveValue("");
    expect(field(labels.phone)).toHaveValue("");
  });

  it("takes the typed details along to another course", async () => {
    const { user, visit } = openSite("/enroll?course=ai-beginner");
    await fillIn(user);
    visit("/courses/ai-advanced");
    visit("/enroll?course=ai-advanced");

    expect(field(labels.course)).toHaveValue("ai-advanced");
    expect(field(labels.name)).toHaveValue("Asha Verma");
    expect(field(labels.email)).toHaveValue("asha@example.com");
    expect(field("Hindi")).toBeChecked();
  });

  it("takes course and details along to the other language, but not the consent", async () => {
    const { user, visit } = openSite("/enroll?course=ai-beginner");
    await user.selectOptions(field(labels.course), "ai-advanced");
    await fillIn(user);
    visit("/hi/enroll?course=ai-beginner");

    expect(field(hindi.labels.course)).toHaveValue("ai-advanced");
    expect(field(hindi.labels.name)).toHaveValue("Asha Verma");
    expect(field(hindi.labels.phone)).toHaveValue("+91 98765 43210");
    expect(field(hindi.languages.hi)).toBeChecked();
    // The visitor has not agreed to the Hindi text yet.
    expect(field(hindi.labels.consent)).not.toBeChecked();

    await enter(user, hindi.labels.name, " Rao");
    visit("/enroll?course=ai-beginner");
    expect(field(labels.name)).toHaveValue("Asha Verma Rao");
  });

  it("forgets the details in both languages once they are sent", async () => {
    answerWith(api, stored);
    const { user, visit } = openSite("/enroll?course=ai-beginner");
    await fillIn(user);
    visit("/hi/enroll?course=ai-beginner");
    await user.click(field(hindi.labels.consent));
    await user.click(screen.getByRole("button", { name: hindi.submit }));
    expect(await screen.findByText(hi.enroll.success.title)).toBeVisible();
    visit("/enroll?course=ai-beginner");

    expect(field(labels.name)).toHaveValue("");
    expect(field(labels.phone)).toHaveValue("");
    expect(field(labels.consent)).not.toBeChecked();
  });

  it("does not store an enquiry twice when it is sent again in the other language", async () => {
    const received = answerWith(api, () => HttpResponse.error(), stored);
    const { user, visit } = openSite("/enroll?course=ai-beginner");
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByText(texts.failure.connection);
    visit("/hi/enroll?course=ai-beginner");
    await user.click(field(hindi.labels.consent));
    await user.click(screen.getByRole("button", { name: hindi.submit }));
    await screen.findByText(hi.enroll.success.title);

    expect(received.map(({ body }) => body.page)).toEqual([
      "http://localhost:3000/enroll",
      "http://localhost:3000/hi/enroll",
    ]);
    expect(received[1]?.key).toBe(received[0]?.key);

    // The English page does not go on saying that it failed.
    visit("/enroll?course=ai-beginner");
    expect(field(labels.name)).toHaveValue("");
    expect(screen.queryByText(texts.failure.connection)).not.toBeInTheDocument();
  });
});
