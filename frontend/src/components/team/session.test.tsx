import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { team } from "@/content/team";
import { apiProblem, mockApi } from "@/test/server";
import {
  comeBack,
  enquiry,
  listOf,
  member,
  openTeamPage,
  page,
  signedIn,
  signedOut,
  signIn,
} from "./team.fixtures";

const api = mockApi();
const texts = team.signIn;

const signInButton = () => screen.findByRole("button", { name: texts.submit });

/** The API answers sign-ins and remembers what it received. */
function answerSignIn(answer: () => Response | Promise<Response>) {
  const received: unknown[] = [];
  api.use(
    http.post("/api/v1/sessions", async ({ request }) => {
      received.push(await request.json());
      return answer();
    }),
  );
  return received;
}

describe("signing in", () => {
  it("asks for email and password, then shows the enquiries", async () => {
    api.use(signedOut, listOf(enquiry()));
    const received = answerSignIn(() => HttpResponse.json(member));
    const user = openTeamPage();
    await signIn(user);

    expect(await screen.findByRole("heading", { name: team.title })).toHaveFocus();
    expect(await screen.findByRole("heading", { name: "Asha Verma" })).toBeInTheDocument();
    expect(screen.getByText(member.full_name)).toBeInTheDocument();
    expect(received).toEqual([{ email: "ravi@example.com", password: "four random words here" }]);
  });

  it("sends nothing while a field is empty", async () => {
    api.use(signedOut);
    const received = answerSignIn(() => HttpResponse.json(member));
    const user = openTeamPage();
    await user.click(await signInButton());

    expect(await screen.findByText(texts.emailMissing)).toBeInTheDocument();
    expect(screen.getByLabelText(texts.email)).toHaveFocus();
    expect(screen.getByLabelText(texts.password)).toHaveAccessibleDescription(
      texts.passwordMissing,
    );
    expect(received).toHaveLength(0);
  });

  it.each([
    ["a wrong password", () => apiProblem(401, "unauthenticated"), texts.refused],
    ["too many attempts", () => apiProblem(429, "rate_limited"), team.tooManyTries],
    ["a broken server", () => apiProblem(500, "internal_error"), team.serverProblem],
    ["no connection", () => HttpResponse.error(), team.noConnection],
  ])("explains %s and keeps the form", async (_case, answer, message) => {
    api.use(signedOut);
    answerSignIn(answer);
    const user = openTeamPage();
    await signIn(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(await signInButton()).toBeEnabled();
    expect(screen.queryByText(texts.ended)).not.toBeInTheDocument();
  });

  it("cannot be sent twice at the same time, and the button keeps the focus", async () => {
    api.use(signedOut);
    const answer = Promise.withResolvers<Response>();
    const received = answerSignIn(() => answer.promise);
    const user = openTeamPage();
    await signIn(user);

    const button = await screen.findByRole("button", { name: texts.submitting });
    await waitFor(() => expect(received).toHaveLength(1));
    await user.click(button);
    answer.resolve(apiProblem(401, "unauthenticated"));
    expect(await screen.findByText(texts.refused)).toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(received).toHaveLength(1);
  });

  it("in another tab shows who is signed in now", async () => {
    const members = [member, { full_name: "Priya Nair", email: "priya@example.com" }];
    api.use(
      http.get("/api/v1/sessions/current", () => HttpResponse.json(members.shift())),
      listOf(enquiry()),
    );
    openTeamPage();
    expect(await screen.findByText("Ravi Kumar")).toBeInTheDocument();
    comeBack();
    expect(await screen.findByText("Priya Nair")).toBeInTheDocument();
    expect(screen.queryByText("Ravi Kumar")).not.toBeInTheDocument();
  });
});

describe("the end of a session", () => {
  it("removes all enquiries, asks to sign in again and keeps the filter", async () => {
    let over = false;
    const asked: string[] = [];
    api.use(
      signedIn,
      http.get("/api/v1/enquiries", ({ request }) => {
        asked.push(new URL(request.url).search);
        return over ? apiProblem(401, "unauthenticated") : page([enquiry()]);
      }),
    );
    answerSignIn(() => HttpResponse.json(member));
    const user = openTeamPage();
    await user.click(await screen.findByLabelText("Contacted"));
    await waitFor(() => expect(asked).toContain("?status=contacted"));
    await screen.findByRole("heading", { name: "Asha Verma" });

    over = true;
    comeBack();
    expect(await screen.findByText(texts.ended)).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();

    over = false;
    asked.length = 0;
    await signIn(user);
    expect(await screen.findByLabelText("Contacted")).toBeChecked();
    await waitFor(() => expect(asked).toEqual(["?status=contacted"]));
  });

  it("comes when the member signs out, and nothing stays on the page", async () => {
    let signedOutAtServer = 0;
    api.use(
      signedIn,
      listOf(enquiry()),
      http.delete("/api/v1/sessions/current", () => {
        signedOutAtServer += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });
    await user.click(screen.getByRole("button", { name: team.signOut.label }));

    expect(await signInButton()).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();
    expect(screen.queryByText(texts.ended)).not.toBeInTheDocument();
    expect(signedOutAtServer).toBe(1);
  });

  it("comes when the member has signed out in another tab", async () => {
    let over = false;
    const list = Promise.withResolvers<Response>();
    api.use(
      http.get("/api/v1/sessions/current", () =>
        over ? apiProblem(401, "unauthenticated") : HttpResponse.json(member),
      ),
      // The list answers late, so only the question who is signed in can notice it.
      http.get("/api/v1/enquiries", async () =>
        over ? (await list.promise).clone() : page([enquiry()]),
      ),
    );
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });
    over = true;
    comeBack();

    expect(await screen.findByText(texts.ended)).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();

    // Whoever signs in next does not see for a moment what the page had loaded before.
    const user = userEvent.setup({ delay: null });
    answerSignIn(() => HttpResponse.json(member));
    await signIn(user);
    expect(await screen.findByRole("heading", { name: team.title })).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();
    list.resolve(page([enquiry({ name: "Meera" })]));
    expect(await screen.findByRole("heading", { name: "Meera" })).toBeInTheDocument();
  });

  it("is not claimed when signing out has failed", async () => {
    api.use(
      signedIn,
      listOf(enquiry()),
      http.delete("/api/v1/sessions/current", () => HttpResponse.error()),
    );
    const user = openTeamPage();
    await user.click(await screen.findByRole("button", { name: team.signOut.label }));

    expect(await screen.findByText(team.signOut.failed)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: team.title })).toBeInTheDocument();
  });
});

it("offers to try again when the API cannot be reached", async () => {
  let reachable = false;
  api.use(
    http.get("/api/v1/sessions/current", () =>
      reachable ? HttpResponse.json(member) : HttpResponse.error(),
    ),
    listOf(enquiry()),
  );
  const user = openTeamPage();
  // The page tries once more by itself, a second later.
  expect(await screen.findByText(team.noConnection, {}, { timeout: 4000 })).toBeInTheDocument();

  reachable = true;
  await user.click(screen.getByRole("button", { name: team.retry }));
  expect(await screen.findByRole("heading", { name: "Asha Verma" })).toBeInTheDocument();
});
