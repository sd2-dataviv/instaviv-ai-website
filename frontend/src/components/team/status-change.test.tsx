import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { team } from "@/content/team";
import { type Enquiry } from "@/lib/api/team";
import { apiProblem, mockApi } from "@/test/server";
import { comeBack, enquiry, listOf, openTeamPage, page, signedIn, statusOf } from "./team.fixtures";

const api = mockApi();
const asha = enquiry();
beforeEach(() => api.use(signedIn, listOf(asha, enquiry({ name: "Meera" }))));

/** The API answers changes of Asha's enquiry and remembers what it received. */
function answerChange(answer: () => Response | Promise<Response>) {
  const received: unknown[] = [];
  api.use(
    http.patch(`/api/v1/enquiries/${asha.id}`, async ({ request }) => {
      received.push(await request.json());
      return answer();
    }),
  );
  return received;
}

/** An API that remembers. It saves each change only when the test says so. */
function twoEnquiries() {
  const meera = enquiry({ name: "Meera" });
  const stored = new Map([asha, meera].map((one) => [one.id, one]));
  const answers = new Map([asha, meera].map(({ id }) => [id, Promise.withResolvers<undefined>()]));
  api.use(
    http.patch<{ id: string }>("/api/v1/enquiries/:id", async ({ params: { id } }) => {
      await answers.get(id)?.promise;
      const changed: Enquiry = { ...(stored.get(id) ?? asha), status: "contacted" };
      stored.set(id, changed);
      return HttpResponse.json(changed);
    }),
  );
  return { meera, stored, answers };
}

const changedByRavi: Enquiry = {
  ...asha,
  status: "contacted",
  status_changed_by: "Ravi Kumar",
  status_changed_at: "2026-12-30T16:00:00Z",
};

describe("changing the status", () => {
  it("saves it, shows who changed it and counts one new enquiry less", async () => {
    const received = answerChange(() => HttpResponse.json(changedByRavi));
    const user = openTeamPage();
    const select = await statusOf("Asha Verma");
    expect(screen.getByLabelText("New (2)")).toBeInTheDocument();
    await user.selectOptions(select, "Contacted");

    expect(await screen.findByText(/Ravi Kumar, 30 Dec 2026, 9:30/)).toBeInTheDocument();
    expect(select).toHaveValue("contacted");
    expect(await statusOf("Meera")).toHaveValue("new");
    expect(screen.getByLabelText("New (1)")).toBeInTheDocument();
    expect(received).toEqual([{ status: "contacted", expected_status: "new" }]);
  });

  it("shows the last choice at once and saves one after the other", async () => {
    const [first, second] = [Promise.withResolvers<Response>(), Promise.withResolvers<Response>()];
    const answers = [first.promise, second.promise];
    const received = answerChange(() => answers.shift() ?? HttpResponse.error());
    const user = openTeamPage();
    const select = await statusOf("Asha Verma");
    // Typing "cl" for "Closed" chooses "Contacted" on the way.
    await user.selectOptions(select, "Contacted");
    expect(select).toHaveValue("contacted");
    expect(select).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(received).toHaveLength(1));
    await user.selectOptions(select, "Closed");
    expect(select).toHaveValue("closed");
    expect(received).toHaveLength(1);

    first.resolve(HttpResponse.json(changedByRavi));
    // The first answer says "Contacted". The page goes on showing the last choice.
    await waitFor(() => expect(received).toHaveLength(2));
    expect(select).toHaveValue("closed");
    second.resolve(HttpResponse.json({ ...changedByRavi, status: "closed" }));
    await waitFor(() => expect(select).toHaveAttribute("aria-busy", "false"));
    expect(select).toHaveValue("closed");
    expect(received).toEqual([
      { status: "contacted", expected_status: "new" },
      { status: "closed", expected_status: "contacted" },
    ]);
  });

  it("keeps what is saved when only the last choice fails", async () => {
    const first = Promise.withResolvers<Response>();
    const answers = [() => first.promise];
    answerChange(() => answers.shift()?.() ?? HttpResponse.error());
    const user = openTeamPage();
    const select = await statusOf("Asha Verma");
    await user.selectOptions(select, "Contacted");
    await user.selectOptions(select, "Closed");
    first.resolve(HttpResponse.json(changedByRavi));

    expect(await screen.findByText(team.row.failed)).toBeInTheDocument();
    expect(select).toHaveValue("contacted");
    expect(screen.getByLabelText("New (1)")).toBeInTheDocument();
  });

  it("sends one change when two letters are typed at once", async () => {
    const received = answerChange(() => HttpResponse.json(changedByRavi));
    openTeamPage();
    const select = await statusOf("Asha Verma");
    // Typing "co" chooses "Contacted" twice, before the page has drawn the first choice.
    fireEvent.change(select, { target: { value: "contacted" } });
    fireEvent.change(select, { target: { value: "contacted" } });

    expect(await screen.findByText(/Ravi Kumar, 30 Dec 2026/)).toBeInTheDocument();
    expect(received).toHaveLength(1);
  });

  it("shows what a colleague has chosen in the meantime, and builds on it", async () => {
    const answers = [
      () =>
        apiProblem(409, "status_changed", {
          status: "enrolled",
          status_changed_by: "Priya Nair",
          status_changed_at: "2026-12-30T16:00:00Z",
        }),
      () => HttpResponse.json({ ...changedByRavi, status: "closed" }),
    ];
    const received = answerChange(() => answers.shift()?.() ?? HttpResponse.error());
    const user = openTeamPage();
    const select = await statusOf("Asha Verma");
    await user.selectOptions(select, "Contacted");

    expect(
      await screen.findByText(
        "Priya Nair set this to “Enrolled” in the meantime. Your change was not saved.",
      ),
    ).toBeInTheDocument();
    expect(select).toHaveValue("enrolled");
    expect(screen.getByLabelText("New (1)")).toBeInTheDocument();

    await user.selectOptions(select, "Closed");
    await waitFor(() => expect(received).toHaveLength(2));
    expect(received[1]).toEqual({ status: "closed", expected_status: "enrolled" });
    await waitFor(() => expect(screen.queryByText(/in the meantime/)).not.toBeInTheDocument());
  });

  it("repeats a refresh that would have brought the old status back", async () => {
    const meera = enquiry({ name: "Meera" });
    const [tooEarly, afterwards] = [
      Promise.withResolvers<Response>(),
      Promise.withResolvers<Response>(),
    ];
    const answers = [page([asha]), tooEarly.promise, afterwards.promise];
    let asked = 0;
    api.use(
      http.get("/api/v1/enquiries", () => {
        asked += 1;
        return answers.shift() ?? HttpResponse.error();
      }),
    );
    const saved = Promise.withResolvers<Response>();
    const received = answerChange(() => saved.promise);
    const user = openTeamPage();
    const select = await statusOf("Asha Verma");
    comeBack();
    await waitFor(() => expect(asked).toBe(2));
    await user.selectOptions(select, "Contacted");
    await waitFor(() => expect(received).toHaveLength(1));
    tooEarly.resolve(page([meera, asha]));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(select).toHaveValue("contacted");

    saved.resolve(HttpResponse.json(changedByRavi));
    await waitFor(() => expect(asked).toBe(3));
    afterwards.resolve(page([meera, changedByRavi]));
    expect(await screen.findByRole("heading", { name: "Meera" })).toBeInTheDocument();
    expect(select).toHaveValue("contacted");
  });

  it("saves two enquiries at the same time, and repeats a stopped refresh after both", async () => {
    const { meera, stored, answers } = twoEnquiries();
    const refresh = Promise.withResolvers<Response>();
    let asked = 0;
    api.use(
      http.get("/api/v1/enquiries", () => {
        asked += 1;
        return asked === 2 ? refresh.promise : page([...stored.values()]);
      }),
    );
    const user = openTeamPage();
    await statusOf("Asha Verma");
    comeBack();
    await waitFor(() => expect(asked).toBe(2));
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    await user.selectOptions(await statusOf("Meera"), "Contacted");

    // A refresh now would not know about the other choice yet.
    answers.get(meera.id)?.resolve(undefined);
    await waitFor(() => expect(stored.get(meera.id)?.status).toBe("contacted"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(asked).toBe(2);
    expect(await statusOf("Asha Verma")).toHaveValue("contacted");

    stored.set("new", enquiry({ name: "Kabir" }));
    answers.get(asha.id)?.resolve(undefined);
    expect(await screen.findByRole("heading", { name: "Kabir" })).toBeInTheDocument();
    expect(asked).toBe(3);
    expect(await statusOf("Asha Verma")).toHaveValue("contacted");
    expect(await statusOf("Meera")).toHaveValue("contacted");
  });

  it("is not undone by a refresh that has read the list before the change was saved", async () => {
    const { stored, answers } = twoEnquiries();
    const refresh = Promise.withResolvers<undefined>();
    let asked = 0;
    api.use(
      http.get("/api/v1/enquiries", async () => {
        asked += 1;
        const list = page([...stored.values()]);
        if (asked === 2) await refresh.promise;
        return list;
      }),
    );
    const user = openTeamPage();
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");
    comeBack();
    await waitFor(() => expect(asked).toBe(2));
    answers.get(asha.id)?.resolve(undefined);
    await waitFor(() => expect(asked).toBe(3));
    refresh.resolve(undefined);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(await statusOf("Asha Verma")).toHaveValue("contacted");
  });

  it.each([
    ["the API is not reachable", () => HttpResponse.error(), team.row.failed],
    ["the enquiry was deleted", () => apiProblem(404, "not_found"), team.row.gone],
  ])("takes the choice back when %s", async (_case, answer, message) => {
    answerChange(answer);
    const user = openTeamPage();
    const select = await statusOf("Asha Verma");
    await user.selectOptions(select, "Enrolled");

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(select).toHaveValue("new");
    expect(screen.getByLabelText("New (2)")).toBeInTheDocument();
  });
});
