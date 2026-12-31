import { act, screen, waitFor } from "@testing-library/react";
import { type UserEvent } from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { type Enquiry } from "@/lib/api/team";
import { mockApi } from "@/test/server";
import { channelName } from "./other-tabs";
import { comeBack, enquiry, openTeamPage, page, signedIn, statusOf } from "./team.fixtures";

const api = mockApi();
const asha = enquiry();
const meera = enquiry({ name: "Meera" });

let stored: Map<string, Enquiry>;
/** Changes that have reached the API. It saves each of them only when the test says so. */
let received: Map<string, PromiseWithResolvers<undefined>>;
/** How often the list was read. The second answer arrives only when the test says so. */
let read: number;
let secondList: PromiseWithResolvers<undefined>;

beforeEach(() => {
  stored = new Map([asha, meera].map((one) => [one.id, one]));
  received = new Map();
  read = 0;
  secondList = Promise.withResolvers();
  api.use(
    signedIn,
    http.get("/api/v1/enquiries", async ({ request }) => {
      const status = new URL(request.url).searchParams.get("status");
      const list = page([...stored.values()].filter((one) => !status || one.status === status));
      read += 1;
      if (read === 2) await secondList.promise;
      return list;
    }),
    http.patch<{ id: string }>("/api/v1/enquiries/:id", async ({ params: { id } }) => {
      const permission = Promise.withResolvers<undefined>();
      received.set(id, permission);
      await permission.promise;
      const changed: Enquiry = { ...(stored.get(id) ?? asha), status: "contacted" };
      stored.set(id, changed);
      return HttpResponse.json(changed);
    }),
  );
});

/** Time for something that must not happen. */
const aMoment = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

async function choose(user: UserEvent, { id, name }: Enquiry) {
  await user.selectOptions(await statusOf(name), "Contacted");
  await waitFor(() => expect(received.has(id)).toBe(true));
}
async function save({ id }: Enquiry) {
  received.get(id)?.resolve(undefined);
  await waitFor(() => expect(stored.get(id)?.status).toBe("contacted"));
  await aMoment();
}
async function secondListArrives() {
  secondList.resolve(undefined);
  await aMoment();
}
/** The member comes back to the page. That refreshes the list. */
async function refresh() {
  await statusOf(asha.name);
  comeBack();
  await waitFor(() => expect(read).toBe(2));
}

describe("a new status is not undone by a list that was read too early", () => {
  it("when the list was on its way before", async () => {
    const user = openTeamPage();
    await refresh();
    await choose(user, asha);
    await secondListArrives();
    expect(await statusOf(asha.name)).toHaveValue("contacted");

    // The refresh is made up for, because it may also bring new enquiries.
    stored.set("new", enquiry({ name: "Kabir" }));
    await save(asha);
    expect(await screen.findByRole("heading", { name: "Kabir" })).toBeInTheDocument();
    expect(await statusOf(asha.name)).toHaveValue("contacted");
    expect(read).toBe(3);
  });

  it("when two statuses are chosen, and the list is loaded again after both", async () => {
    const user = openTeamPage();
    await refresh();
    await choose(user, asha);
    await choose(user, meera);
    await save(meera);
    expect(read).toBe(2);
    expect(await statusOf(asha.name)).toHaveValue("contacted");

    await save(asha);
    expect(read).toBe(3);
    expect(await statusOf(asha.name)).toHaveValue("contacted");
    expect(await statusOf(meera.name)).toHaveValue("contacted");
  });

  it("when the list was asked for in the meantime", async () => {
    const user = openTeamPage();
    await choose(user, asha);
    await refresh();
    await save(asha);
    await secondListArrives();
    expect(await statusOf(asha.name)).toHaveValue("contacted");
    expect(read).toBe(3);
  });

  it("when the list arrives while another change is still on its way", async () => {
    const user = openTeamPage();
    await choose(user, asha);
    await choose(user, meera);
    await refresh();
    await save(asha);
    await secondListArrives();
    expect(await statusOf(asha.name)).toHaveValue("contacted");

    await save(meera);
    expect(read).toBe(3);
    expect(await statusOf(asha.name)).toHaveValue("contacted");
    expect(await statusOf(meera.name)).toHaveValue("contacted");
  });

  it("when another filter was chosen in the meantime", async () => {
    const user = openTeamPage();
    await choose(user, asha);
    await user.click(screen.getByLabelText(/^New/));
    await waitFor(() => expect(read).toBe(2));
    await save(asha);
    await secondListArrives();
    expect(await statusOf(meera.name)).toBeInTheDocument();
    expect(screen.queryByText(asha.name)).not.toBeInTheDocument();
  });

  it("when the list belongs to the next member, who has signed in in another tab", async () => {
    const user = openTeamPage();
    await choose(user, asha);
    const priya = { full_name: "Priya Nair", email: "priya@example.com" };
    api.use(http.get("/api/v1/sessions/current", () => HttpResponse.json(priya)));
    const otherTab = new BroadcastChannel(channelName);
    otherTab.postMessage(null);
    expect(await screen.findByText(priya.full_name)).toBeInTheDocument();
    await secondListArrives();
    expect(await statusOf(asha.name)).toHaveValue("new");

    await save(asha);
    expect(await statusOf(asha.name)).toHaveValue("contacted");
    otherTab.close();
  });
});
