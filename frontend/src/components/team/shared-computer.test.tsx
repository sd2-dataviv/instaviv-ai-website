import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { team } from "@/content/team";
import { type Enquiry, type TeamMember } from "@/lib/api/team";
import { saveFile } from "@/lib/save-file";
import { apiProblem, mockApi } from "@/test/server";
import * as otherTabs from "./other-tabs";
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
/** The API answers the first change only when a test says so, and if the test wants, with this. */
let firstAnswer: PromiseWithResolvers<Response | undefined>;
let otherTab: BroadcastChannel;

const whoIsSignedIn = () => (who ? HttpResponse.json(who) : apiProblem(401, "unauthenticated"));

beforeEach(() => {
  who = member;
  events = [];
  stored = new Map([asha, meera].map((one) => [one.id, one]));
  firstAnswer = Promise.withResolvers();
  otherTab = new BroadcastChannel(otherTabs.channelName);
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
      return (isFirst && (await firstAnswer.promise)) || HttpResponse.json(changed);
    }),
  );
});
afterEach(() => otherTab.close());

const signOut = async () => screen.findByRole("button", { name: team.signOut.label });
/** Time for something that must not happen. */
const aMoment = () => act(() => new Promise((resolve) => setTimeout(resolve, 60)));
const closeWindow = () => window.dispatchEvent(new Event("pagehide"));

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

  it("signing out goes on when a change fails, and the next page says so", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    await user.click(await signOut());
    // From now on nothing can be chosen that would arrive too late.
    await waitFor(() => expect(screen.getByRole("main")).toHaveAttribute("inert"));
    firstAnswer.resolve(HttpResponse.error());

    expect(await screen.findByText(team.signIn.unsaved)).toBeInTheDocument();
    expect(events.at(-1)).toBe("Ravi Kumar signs out");
    comeBack();
    await aMoment();
    expect(screen.getByText(team.signIn.unsaved)).toBeInTheDocument();

    await signIn(user);
    await user.click(await signOut());
    await screen.findByRole("button", { name: team.signIn.submit });
    expect(screen.queryByText(team.signIn.unsaved)).not.toBeInTheDocument();
  });

  it("whoever closes the window while signing out waits is signed out all the same", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    closeWindow();
    await aMoment();
    expect(events).toEqual(["Ravi Kumar changes Asha Verma: contacted"]);

    await user.click(await signOut());
    await screen.findByRole("button", { name: team.signOut.leaving });
    const sent = vi.spyOn(globalThis, "fetch");
    onTestFinished(() => sent.mockRestore());
    closeWindow();
    await waitFor(() => expect(events.at(-1)).toBe("Ravi Kumar signs out"));
    // Otherwise the browser would give the request up together with the page.
    expect(sent.mock.lastCall?.[1]).toHaveProperty("keepalive", true);
  });

  it("signing out does not repeat what the member has seen before", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    firstAnswer.resolve(HttpResponse.error());
    expect(await screen.findByText(team.row.failed)).toBeInTheDocument();
    await user.click(await signOut());
    await screen.findByRole("button", { name: team.signIn.submit });
    expect(screen.queryByText(team.signIn.unsaved)).not.toBeInTheDocument();
  });

  it("signing out says that a change is lost, also when the session was over already", async () => {
    const over = () => apiProblem(401, "unauthenticated");
    api.use(http.delete("/api/v1/sessions/current", over));
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    await user.click(await signOut());
    firstAnswer.resolve(over());
    expect(await screen.findByText(team.signIn.unsaved)).toBeInTheDocument();
    await aMoment();
    expect(screen.getByText(team.signIn.unsaved)).toBeInTheDocument();
  });

  it("the list can be used again when signing out has failed", async () => {
    let tries = 0;
    api.use(
      http.delete("/api/v1/sessions/current", () => {
        tries += 1;
        return HttpResponse.error();
      }),
    );
    const user = openTeamPage();
    await user.click(await signOut());
    await screen.findByText(team.signOut.failed);
    await waitFor(() => expect(screen.getByRole("main")).not.toHaveAttribute("inert"));
    closeWindow();
    await aMoment();
    expect(tries).toBe(1);
  });

  it("a change that fails leaves the list of the next member alone", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    await waitFor(() => expect(events).toHaveLength(1));
    stored.set(asha.id, { ...asha, status: "enrolled" });
    who = priya;
    otherTab.postMessage(null);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();
    expect(await statusOf("Asha Verma")).toHaveValue("enrolled");

    firstAnswer.resolve(HttpResponse.error());
    await aMoment();
    expect(await statusOf("Asha Verma")).toHaveValue("enrolled");
  });

  it("a refused change does not throw out the next member", async () => {
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    await waitFor(() => expect(events).toHaveLength(1));
    who = priya;
    otherTab.postMessage(null);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

    firstAnswer.resolve(apiProblem(401, "unauthenticated"));
    await aMoment();
    expect(screen.getByText(priya.full_name)).toBeInTheDocument();
  });

  describe("a CSV file that is still loading", () => {
    async function download() {
      const file = Promise.withResolvers<Response>();
      api.use(http.get("/api/v1/enquiries/export", () => file.promise));
      const user = openTeamPage();
      await user.click(await screen.findByRole("button", { name: team.filter.download }));
      return { user, file };
    }

    it("does not go to the next member", async () => {
      const { user, file } = await download();
      await user.click(await signOut());
      await signIn(user);
      expect(await screen.findByText(priya.full_name)).toBeInTheDocument();

      file.resolve(new HttpResponse("name"));
      await aMoment();
      expect(saveFile).not.toHaveBeenCalled();
    });

    it("is not saved any more while signing out waits for a change", async () => {
      const { user, file } = await download();
      await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
      await user.click(await signOut());
      await screen.findByRole("button", { name: team.signOut.leaving });

      file.resolve(new HttpResponse("name"));
      await aMoment();
      expect(saveFile).not.toHaveBeenCalled();
    });
  });
});

describe("in the moment after a message from another tab, before the page is drawn again", () => {
  /** Speaks for the other tab. A real message would arrive a little later. */
  function hearOtherTabs() {
    const listen = vi.spyOn(otherTabs, "listenToOtherTabs");
    return () => listen.mock.calls.forEach(([listener]) => listener());
  }
  afterEach(() => vi.restoreAllMocks());

  it("no status is saved under the name of the next member", async () => {
    const message = hearOtherTabs();
    openTeamPage();
    const select = await statusOf("Asha Verma");
    who = priya;
    message();
    fireEvent.change(select, { target: { value: "closed" } });
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();
    await aMoment();
    expect(events).toEqual([]);
    expect(await statusOf("Asha Verma")).toHaveValue("new");
  });

  it("no CSV file is saved when nobody is signed in any more", async () => {
    api.use(http.get("/api/v1/enquiries/export", () => new HttpResponse("name")));
    const message = hearOtherTabs();
    openTeamPage();
    const button = await screen.findByRole("button", { name: team.filter.download });
    who = null;
    message();
    fireEvent.click(button);
    await screen.findByRole("button", { name: team.signIn.submit });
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
