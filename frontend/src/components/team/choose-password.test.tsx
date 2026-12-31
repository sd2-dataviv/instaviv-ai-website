import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { team } from "@/content/team";
import { apiProblem, mockApi } from "@/test/server";
import { ChoosePassword } from "./choose-password";

const api = mockApi();
const texts = team.password;

function open(address = "/team/password#secret-token"): UserEvent {
  window.history.replaceState(null, "", address);
  render(<ChoosePassword />);
  return userEvent.setup({ delay: null });
}

/** The browser does this when a second link is opened in the same tab. */
function openNextLink(token: string) {
  window.history.replaceState(null, "", `/team/password#${token}`);
  act(() => void window.dispatchEvent(new HashChangeEvent("hashchange")));
}

function answerWith(answer: () => Response | Promise<Response>) {
  const received: unknown[] = [];
  api.use(
    http.post("/api/v1/passwords", async ({ request }) => {
      received.push(await request.json());
      return answer();
    }),
  );
  return received;
}

async function choose(user: UserEvent, password: string) {
  await user.click(screen.getByLabelText(texts.label));
  await user.paste(password);
  await user.click(screen.getByRole("button", { name: texts.submit }));
}

describe("choosing a password", () => {
  it("saves it with the token of the link, which leaves the address at once", async () => {
    const received = answerWith(() => new HttpResponse(null, { status: 204 }));
    const user = open();
    expect(window.location.href).not.toContain("secret-token");
    await choose(user, "four random words here");

    expect(await screen.findByRole("heading", { name: texts.savedTitle })).toHaveFocus();
    expect(screen.getByRole("link", { name: texts.toSignIn })).toHaveAttribute("href", "/team");
    expect(received).toEqual([{ token: "secret-token", password: "four random words here" }]);
  });

  it.each([
    ["eleven characters", "elevenchars", texts.tooShort],
    ["more than 200 characters", "a".repeat(201), texts.tooLong],
    // Two units each in JavaScript, one character for the API.
    ["six emojis", "😀".repeat(6), texts.tooShort],
  ])("refuses %s without asking the API", async (_case, password, message) => {
    const received = answerWith(() => new HttpResponse(null, { status: 204 }));
    const user = open();
    await choose(user, password);
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(received).toHaveLength(0);
  });

  it.each([
    ["the link was used or is too old", () => apiProblem(400, "invalid_link"), texts.refused],
    ["there were too many attempts", () => apiProblem(429, "rate_limited"), team.tooManyTries],
    ["there is no connection", () => HttpResponse.error(), team.noConnection],
  ])("says when %s", async (_case, answer, message) => {
    answerWith(answer);
    const user = open();
    await choose(user, "four random words here");
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
  });

  it("says at the field why the API refuses a password, and the link stays usable", async () => {
    const problems = [{ field: "password", code: "easy_to_guess" }];
    const received = answerWith(() => apiProblem(422, "validation_error", problems));
    const user = open();
    await choose(user, "Instaviv@123");
    expect(await screen.findByText(texts.easyToGuess)).toBeInTheDocument();
    expect(screen.getByLabelText(texts.label)).toHaveFocus();
    expect(screen.queryByText(texts.refused)).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText(texts.label));
    await choose(user, "four random words here");
    expect(received).toHaveLength(2);
  });

  it("takes the token of a second link that is opened in the same tab", async () => {
    const answers = [() => apiProblem(400, "invalid_link")];
    const received = answerWith(
      () => answers.shift()?.() ?? new HttpResponse(null, { status: 204 }),
    );
    const user = open();
    await choose(user, "four random words here");
    expect(await screen.findByText(texts.refused)).toBeInTheDocument();

    openNextLink("second-token");
    expect(window.location.href).not.toContain("second-token");
    expect(screen.queryByText(texts.refused)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: texts.submit }));
    expect(await screen.findByText(texts.savedTitle)).toBeInTheDocument();
    expect(received).toMatchObject([{ token: "secret-token" }, { token: "second-token" }]);

    openNextLink("third-token");
    expect(screen.getByLabelText(texts.label)).toHaveValue("");
  });

  it("asks for the link when the page was opened without it", async () => {
    const received = answerWith(() => new HttpResponse(null, { status: 204 }));
    // For example after a reload: the token has left the address.
    const user = open("/team/password");
    await choose(user, "four random words here");
    expect(await screen.findByText(texts.openLink)).toBeInTheDocument();
    expect(received).toHaveLength(0);
  });

  it("is sent once, and the button keeps the focus", async () => {
    const answer = Promise.withResolvers<Response>();
    const received = answerWith(() => answer.promise);
    const user = open();
    await choose(user, "four random words here");
    const button = await screen.findByRole("button", { name: texts.submitting });
    await waitFor(() => expect(received).toHaveLength(1));
    await user.click(button);
    answer.resolve(apiProblem(429, "rate_limited"));
    expect(await screen.findByText(team.tooManyTries)).toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(received).toHaveLength(1);
  });

  it("can show what was typed", async () => {
    const user = open();
    expect(screen.getByLabelText(texts.label)).toHaveAttribute("type", "password");
    await user.click(screen.getByLabelText(texts.show));
    expect(screen.getByLabelText(texts.label)).toHaveAttribute("type", "text");
  });
});
