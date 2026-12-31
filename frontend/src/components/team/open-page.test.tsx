import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { team } from "@/content/team";
import { type TeamMember } from "@/lib/api/team";
import { apiProblem, mockApi } from "@/test/server";
import { ChoosePassword } from "./choose-password";
import { channelName } from "./other-tabs";
import {
  comeBack,
  enquiry,
  listOf,
  member,
  openTeamPage,
  page,
  signIn,
  signInAndOut,
} from "./team.fixtures";
import { TeamApp } from "./team-app";

const api = mockApi();
const colleague: TeamMember = { full_name: "Priya Nair", email: "priya@example.com" };

/** What the API says to the question who is signed in, one answer after the other. */
function whoIsSignedIn(answer: (question: number) => Response | Promise<Response>) {
  const asked = vi.fn();
  api.use(
    http.get("/api/v1/sessions/current", () => {
      asked();
      return answer(asked.mock.calls.length);
    }),
  );
  return asked;
}

describe("tabs of the same browser", () => {
  let otherTab: BroadcastChannel;
  const heard = vi.fn();
  beforeEach(() => {
    heard.mockClear();
    otherTab = new BroadcastChannel(channelName);
    otherTab.onmessage = heard;
  });
  afterEach(() => otherTab.close());

  it("show nothing under the old name once somebody else has signed in", async () => {
    const answer = Promise.withResolvers<Response>();
    whoIsSignedIn((question) => (question === 1 ? HttpResponse.json(member) : answer.promise));
    api.use(listOf(enquiry()));
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });

    otherTab.postMessage(null);
    expect(await screen.findByText(team.loading)).toBeInTheDocument();
    expect(screen.queryByText(member.full_name)).not.toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();
    answer.resolve(HttpResponse.json(colleague));
    expect(await screen.findByText(colleague.full_name)).toBeInTheDocument();
  });

  it("forget what the member before has loaded", async () => {
    let lists = 0;
    whoIsSignedIn((question) => HttpResponse.json(question === 1 ? member : colleague));
    api.use(
      http.get("/api/v1/enquiries", () => {
        lists += 1;
        return lists === 1 ? page([enquiry()]) : new Promise<Response>(() => {});
      }),
    );
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });
    otherTab.postMessage(null);
    expect(await screen.findByText(colleague.full_name)).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();
  });

  it("hear about signing in and signing out", async () => {
    const asked = whoIsSignedIn(() => apiProblem(401, "unauthenticated"));
    api.use(listOf(enquiry()), ...signInAndOut);
    const user = openTeamPage();
    await signIn(user);
    await waitFor(() => expect(heard).toHaveBeenCalledTimes(1));

    await user.click(await screen.findByRole("button", { name: team.signOut.label }));
    await waitFor(() => expect(heard).toHaveBeenCalledTimes(2));
    // The tab itself knows already.
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("hear that a new password has signed this browser out", async () => {
    api.use(http.post("/api/v1/passwords", () => new HttpResponse(null, { status: 204 })));
    window.history.replaceState(null, "", "/team/password#token");
    render(<ChoosePassword />);
    const user = userEvent.setup({ delay: null });
    await user.type(screen.getByLabelText(team.password.label), "four random words here");
    await user.click(screen.getByRole("button", { name: team.password.submit }));
    await waitFor(() => expect(heard).toHaveBeenCalledTimes(1));
  });
});

describe("a page that stays open", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());
  const wait = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000));

  it("hides the enquiries within a minute after the account was disabled", async () => {
    whoIsSignedIn((question) =>
      question === 1 ? HttpResponse.json(member) : apiProblem(401, "unauthenticated"),
    );
    api.use(listOf(enquiry()));
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });

    await wait(60);
    expect(await screen.findByText(team.signIn.ended)).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();
    comeBack();
    await wait(1);
    expect(screen.getByText(team.signIn.ended)).toBeInTheDocument();
  });

  it("stays as it is while the connection is interrupted", async () => {
    const asked = whoIsSignedIn((question) =>
      question === 1 ? HttpResponse.json(member) : HttpResponse.error(),
    );
    api.use(listOf(enquiry()));
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });

    // The second question and, a second later, its repetition.
    await wait(60);
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(3), { timeout: 3000 });
    await wait(1);
    expect(screen.getByRole("heading", { name: "Asha Verma" })).toBeInTheDocument();
    expect(screen.queryByText(team.noConnection)).not.toBeInTheDocument();
  });

  it("hides the enquiries when nobody could say for 15 minutes who is signed in", async () => {
    let reachable = true;
    const asked = whoIsSignedIn(() =>
      reachable ? HttpResponse.json(member) : HttpResponse.error(),
    );
    api.use(listOf(enquiry()));
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });
    /** Every minute one question and, a second later, its repetition. */
    async function minutesWithoutConnection(count: number) {
      for (let minute = 0; minute < count; minute += 1) {
        const before = asked.mock.calls.length;
        await wait(60);
        await waitFor(() => expect(asked.mock.calls.length).toBeGreaterThan(before));
        await wait(2);
      }
    }

    reachable = false;
    await minutesWithoutConnection(14);
    expect(screen.getByRole("heading", { name: "Asha Verma" })).toBeInTheDocument();
    await minutesWithoutConnection(2);
    expect(await screen.findByText(team.noConnection)).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();

    reachable = true;
    await wait(60);
    expect(await screen.findByRole("heading", { name: "Asha Verma" })).toBeInTheDocument();
  });

  it.each([
    [11, "still shows the enquiries"],
    [13, "hides them at once, because no session lasts that long"],
  ])("after %i hours in the background %s", async (hours) => {
    whoIsSignedIn((question) =>
      question === 1 ? HttpResponse.json(member) : new Promise<Response>(() => {}),
    );
    api.use(listOf(enquiry()));
    openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });
    vi.setSystemTime(Date.now() + hours * 3_600_000);
    comeBack();
    await wait(1);
    const isOver = hours > 12;
    expect(screen.queryAllByText("Asha Verma")).toHaveLength(isOver ? 0 : 1);
    expect(screen.queryAllByText(team.signIn.ended)).toHaveLength(isOver ? 1 : 0);
  });

  it("a late refusal from the night does not throw out whoever has just signed in", async () => {
    const lists: PromiseWithResolvers<Response>[] = [];
    whoIsSignedIn((question) =>
      question === 1 ? HttpResponse.json(member) : new Promise<Response>(() => {}),
    );
    api.use(
      http.get("/api/v1/enquiries", () => {
        lists.push(Promise.withResolvers<Response>());
        return lists.length === 2 ? lists[1]?.promise : page([enquiry()]);
      }),
      http.post("/api/v1/sessions", () => HttpResponse.json(colleague)),
    );
    const user = openTeamPage();
    await screen.findByRole("heading", { name: "Asha Verma" });
    vi.setSystemTime(Date.now() + 13 * 3_600_000);
    comeBack();
    await screen.findByText(team.signIn.ended);
    await waitFor(() => expect(lists).toHaveLength(2));
    await signIn(user);
    expect(await screen.findByText(colleague.full_name)).toBeInTheDocument();

    lists[1]?.resolve(apiProblem(401, "unauthenticated"));
    await wait(1);
    expect(screen.getByText(colleague.full_name)).toBeInTheDocument();
  });

  it("asks again who is signed in when the member goes back to it", async () => {
    whoIsSignedIn((question) => HttpResponse.json(question === 1 ? member : colleague));
    api.use(listOf(enquiry()));
    // Next.js keeps a page that somebody leaves, hidden, and shows it again.
    const kept = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <TeamApp />
      </Activity>
    );
    const { rerender } = render(kept("visible"));
    await screen.findByText(member.full_name);
    rerender(kept("hidden"));
    rerender(kept("visible"));
    expect(await screen.findByText(colleague.full_name)).toBeInTheDocument();
  });

  it("asks nothing while nobody is signed in", async () => {
    const asked = whoIsSignedIn(() => apiProblem(401, "unauthenticated"));
    openTeamPage();
    await screen.findByRole("button", { name: team.signIn.submit });
    await wait(180);
    expect(asked).toHaveBeenCalledTimes(1);
  });
});
