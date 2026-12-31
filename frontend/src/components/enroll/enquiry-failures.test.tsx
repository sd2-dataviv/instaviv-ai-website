import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { track } from "@/lib/analytics";
import { apiProblem, mockApi } from "@/test/server";
import {
  answerWith,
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

describe("an enquiry that does not arrive", () => {
  beforeEach(() => vi.mocked(track).mockClear());
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [
      "the database is down",
      () => apiProblem(503, "service_unavailable"),
      texts.failure.unavailable,
    ],
    ["too many people enroll", () => apiProblem(429, "rate_limited"), texts.failure.busy],
    ["the connection breaks", () => HttpResponse.error(), texts.failure.connection],
    [
      "Nginx gives up waiting",
      () => HttpResponse.html("<h1>504</h1>", { status: 504 }),
      texts.failure.connection,
    ],
    [
      "a Wi-Fi sign-in page answers instead",
      () => HttpResponse.html("<p>Please sign in</p>"),
      texts.failure.connection,
    ],
    ["the answer names no enquiry", () => HttpResponse.json({}), texts.failure.connection],
  ])("says so when %s, keeps the text and offers other ways", async (_case, answer, message) => {
    answerWith(api, answer);
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());

    const alert = screen.getByRole("alert");
    expect(await within(alert).findByText(message)).toBeInTheDocument();
    expect(within(alert).getByText("Other ways to reach us")).toBeInTheDocument();
    expect(field(texts.form.labels.name)).toHaveValue("Asha Verma");
    expect(field(texts.form.labels.phone)).toHaveValue("+91 98765 43210");
    expect(submitButton()).toHaveFocus();
    expect(screen.queryByText(texts.success.title)).not.toBeInTheDocument();
    // There is no mistake in the fields.
    expect(screen.queryByText(texts.form.errorSummary)).not.toBeInTheDocument();
    expect(lead()).toEqual([]);
  });

  it("says that nothing was sent when the visitor was offline from the start", async () => {
    answerWith(api, () => HttpResponse.error());
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    expect(await screen.findByText(texts.failure.offline)).toBeInTheDocument();
  });

  it("does not say so when the connection was lost on the way", async () => {
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    answerWith(api, () => {
      // The enquiry may have arrived. Only the answer is missing.
      online.mockReturnValue(false);
      return HttpResponse.error();
    });
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    expect(await screen.findByText(texts.failure.connection)).toBeInTheDocument();
  });

  it("keeps the key for a retry, so that one enquiry is stored", async () => {
    const received = answerWith(api, () => HttpResponse.error(), stored);
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    await screen.findByText(texts.failure.connection);
    await user.click(submitButton());
    await screen.findByText(texts.success.title);
    expect(received).toHaveLength(2);
    expect(received[1]).toEqual(received[0]);
    expect(lead()).toHaveLength(1);
  });

  it("points to the field when the API refuses one", async () => {
    answerWith(api, () =>
      apiProblem(422, "validation_error", [{ field: "phone", code: "phone_invalid" }]),
    );
    const user = renderEnrollment();
    await fillIn(user);
    await user.click(submitButton());
    expect(await screen.findByText(texts.form.errors.phone)).toBeInTheDocument();
    await waitFor(() => expect(field(texts.form.labels.phone)).toHaveFocus());
  });
});
