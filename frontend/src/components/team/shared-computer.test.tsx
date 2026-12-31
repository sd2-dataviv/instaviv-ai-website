import { act, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { team } from "@/content/team";
import { type Enquiry, type TeamMember } from "@/lib/api/team";
import { saveFile } from "@/lib/save-file";
import { apiProblem, mockApi } from "@/test/server";
import { channelName } from "./other-tabs";
import { comeBack, enquiry, member, openTeamPage, page, signIn, statusOf } from "./team.fixtures";

vi.mock("@/lib/save-file", () => ({ saveFile: vi.fn() }));

const api = mockApi();
const priya: TeamMember = { full_name: "Priya Nair", email: "priya@example.com" };
const asha = enquiry();
const meera = enquiry({ name: "Meera" });

/** Whose cookie the browser has. Everyone who signs in here is Priya. */
let who: TeamMember | null;
/** What reaches the API, and under which name. */
let events: string[];
let stored: Map<string, Enquiry>;
/** The API answers the first change only when a test says so. */
let firstAnswer: PromiseWithResolvers<undefined>;
let otherTab: BroadcastChannel;

const whoIsSignedIn = () => (who ? HttpResponse.json(who) : apiProblem(401, "unauthenticated"));

beforeEach(() => {
  who = member;
  events = [];
  stored = new Map([asha, meera].map((one) => [one.id, one]));
  firstAnswer = Promise.withResolvers();
  otherTab = new BroadcastChannel(channelName);
  api.use(
    http.get("/api/v1/sessions/current", whoIsSignedIn),
    http.post("/api/v1/sessions", () => {
      who = priya;
      events.push("Priya Nair signs in");
      return HttpResponse.json(who);
    }),
    http.delete("/api/v1/sessions/current", () => {
      events.push(`${who?.full_name} signs out`);
      who = null;
      return new HttpResponse(null, { status: 204 });
    }),
    http.get("/api/v1/enquiries", () => page([...stored.values()])),
    http.patch<{ id: string }>("/api/v1/enquiries/:id", async ({ params: { id }, request }) => {
      const { status } = (await request.json()) as Pick<Enquiry, "status">;
      const before = stored.get(id) ?? asha;
      const isFirst = !events.some((event) => event.includes("changes"));
      events.push(`${who?.full_name} changes ${before.name}: ${status}`);
      if (!who) return apiProblem(401, "unauthenticated");
      const changed = { ...before, status, status_changed_by: who.full_name };
      stored.set(id, changed);
      if (isFirst) await firstAnswer.promise;
      return HttpResponse.json(changed);
    }),
  );
});
afterEach(() => otherTab.close());

const signOut = async () => screen.findByRole("button", { name: team.signOut.label });
/** Time for something that must not happen. */
const aMoment = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));

describe("on a computer that several members use", () => {
  it("signing out waits for the changes that are on their way", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    // Waits for the answer to the first choice.
    await user.selectOptions(await statusOf("Asha Verma"), "Closed");
    await user.selectOptions(await statusOf("Meera"), "Contacted");
    await user.click(await signOut());
    expect(await screen.findByRole("button", { name: team.signOut.leaving })).toBeInTheDocument();
    await aMoment();
    firstAnswer.resolve(undefined);

    await signIn(user);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();
    expect(await statusOf("Asha Verma")).toHaveValue("closed");
    expect(events).toEqual([
      "Ravi Kumar changes Asha Verma: contacted",
      "Ravi Kumar changes Meera: contacted",
      "Ravi Kumar changes Asha Verma: closed",
      "Ravi Kumar signs out",
      "Priya Nair signs in",
    ]);
  });

  it("a choice that waits is not saved under the name of the next member", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    await user.selectOptions(await statusOf("Asha Verma"), "Closed");
    await waitFor(() => expect(events).toHaveLength(1));
    who = priya;
    otherTab.postMessage(null);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

    firstAnswer.resolve(undefined);
    await aMoment();
    expect(events).toEqual(["Ravi Kumar changes Asha Verma: contacted"]);
    expect(await statusOf("Asha Verma")).toHaveValue("contacted");
  });

  it("a CSV file does not go to the next member", async () => {
    const file = Promise.withResolvers<Response>();
    api.use(http.get("/api/v1/enquiries/export", () => file.promise));
    const user = openTeamPage();
    await user.click(await screen.findByRole("button", { name: team.filter.download }));
    await user.click(await signOut());
    await signIn(user);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

    file.resolve(new HttpResponse("name"));
    await aMoment();
    expect(saveFile).not.toHaveBeenCalled();
  });
});

describe("a late answer to the question who is signed in", () => {
  /** The second question gets its answer only when a test says so. */
  function answerLate() {
    const answer = Promise.withResolvers<Response>();
    let asked = 0;
    api.use(
      http.get("/api/v1/sessions/current", () => {
        asked += 1;
        return asked === 2 ? answer.promise : whoIsSignedIn();
      }),
    );
    return { answer, secondQuestion: () => waitFor(() => expect(asked).toBe(2)) };
  }

  it("does not bring the old name back", async () => {
    const { answer, secondQuestion } = answerLate();
    const user = openTeamPage();
    await statusOf("Asha Verma");
    comeBack();
    await secondQuestion();
    await user.click(await signOut());
    await signIn(user);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

    answer.resolve(HttpResponse.json(member));
    await aMoment();
    expect(screen.getByText(priya.full_name)).toBeInTheDocument();
    expect(screen.queryByText(member.full_name)).not.toBeInTheDocument();
  });

  it("does not bring the member back who has just signed out", async () => {
    const { answer, secondQuestion } = answerLate();
    const user = openTeamPage();
    await statusOf("Asha Verma");
    comeBack();
    await secondQuestion();
    await user.click(await signOut());
    await screen.findByRole("button", { name: team.signIn.submit });

    answer.resolve(HttpResponse.json(member));
    await aMoment();
    expect(screen.queryByText(member.full_name)).not.toBeInTheDocument();
    expect(screen.queryByText(team.signIn.ended)).not.toBeInTheDocument();
  });

  it("does not throw out whoever has just signed in here", async () => {
    who = null;
    const { answer, secondQuestion } = answerLate();
    const user = openTeamPage();
    await screen.findByRole("button", { name: team.signIn.submit });
    comeBack();
    await secondQuestion();
    await signIn(user);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

    answer.resolve(apiProblem(401, "unauthenticated"));
    await aMoment();
    expect(screen.getByText(priya.full_name)).toBeInTheDocument();
    expect(await statusOf("Meera")).toBeInTheDocument();
  });

  it("does not throw out whoever has just signed in in another tab", async () => {
    const { answer, secondQuestion } = answerLate();
    openTeamPage();
    await statusOf("Asha Verma");
    who = null;
    otherTab.postMessage(null);
    await secondQuestion();
    who = priya;
    otherTab.postMessage(null);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

    answer.resolve(apiProblem(401, "unauthenticated"));
    await aMoment();
    expect(screen.getByText(priya.full_name)).toBeInTheDocument();
  });
});
