import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { track } from "@/lib/analytics";
import { enter, field, renderEnrollment, texts } from "./enrollment.fixtures";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

describe("choice of the course", () => {
  beforeEach(() => vi.mocked(track).mockClear());

  it("is taken from the link and shown with its summary before the form", () => {
    renderEnrollment("?course=ai-for-kids");
    expect(field(texts.form.labels.course)).toHaveValue("ai-for-kids");
    expect(screen.getByRole("heading", { name: "AI for Kids" })).toBeInTheDocument();
    expect(screen.getByText("Summary of AI for Kids")).toBeInTheDocument();
    expect(track).toHaveBeenCalledWith("select_course", { course: "ai-for-kids" });
  });

  it("falls back to “not sure” for a course that does not exist", () => {
    renderEnrollment("?course=python-bootcamp");
    expect(field(texts.form.labels.course)).toHaveValue("not-sure");
    expect(screen.getByRole("link", { name: "Find my course" })).toBeInTheDocument();
  });

  it("offers the five courses when the link names none, and can be changed", async () => {
    const user = renderEnrollment("");
    await user.click(screen.getByRole("button", { name: /^AI for Adults/ }));
    expect(field(texts.form.labels.course)).toHaveValue("ai-for-adults");
    // The pressed button is gone, so the focus moves on, and screen readers hear the choice.
    expect(screen.getByRole("button", { name: texts.change })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Your course: AI for Adults");
    await user.click(screen.getByRole("button", { name: texts.change }));
    await user.click(screen.getByRole("button", { name: texts.notSure.label }));
    expect(field(texts.form.labels.course)).toHaveValue("not-sure");
  });

  it("keeps what the visitor has typed when the course changes", async () => {
    const user = renderEnrollment();
    await enter(user, texts.form.labels.name, "Asha");
    await user.selectOptions(field(texts.form.labels.course), "ai-advanced");
    expect(screen.getByText("Summary of AI Advanced")).toBeInTheDocument();
    expect(field(texts.form.labels.name)).toHaveValue("Asha");
  });
});
