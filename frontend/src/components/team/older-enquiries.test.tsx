import { focusManager } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { team } from "@/content/team";
import { apiProblem, mockApi } from "@/test/server";
import { browsers, tap } from "@/test/tap";
import { comeBack, enquiry, openTeamPage, page, signedIn, statusOf } from "./team.fixtures";

const api = mockApi();
beforeEach(() => api.use(signedIn));
afterEach(() => {
  vi.useRealTimers();
  focusManager.setFocused(undefined);
});

const person = (name: string) => screen.findByRole("heading", { name });
const more = () => screen.findByRole("button", { name: team.list.more });
const meera = enquiry({ name: "Meera", phone: "+911111122222" });
const kabir = enquiry({ name: "Kabir", phone: "+913333344444" });

/** The newest enquiry comes first, the older ones on request. */
function answerWith(older: () => Response | Promise<Response>) {
  api.use(
    http.get("/api/v1/enquiries", ({ request }) => {
      const query = new URL(request.url).searchParams;
      if (query.has("status")) return page([enquiry({ name: "Zoya", status: "contacted" })]);
      if (query.get("cursor") === "older") return older();
      if (query.get("cursor") === "oldest") return page([kabir]);
      return page([enquiry()], { next_cursor: "older" });
    }),
  );
}

describe("older enquiries", () => {
  const asha = enquiry();
  const newest = enquiry({ name: "Zoya" });
  /** How often the first page and the older ones were asked for. */
  let asked: { newest: number; older: number };
  beforeEach(() => {
    asked = { newest: 0, older: 0 };
  });

  it("wait for a refresh instead of stopping it", async () => {
    const refresh = Promise.withResolvers<undefined>();
    api.use(
      http.get("/api/v1/enquiries", async ({ request }) => {
        if (new URL(request.url).searchParams.has("cursor")) return page([meera]);
        asked.newest += 1;
        if (asked.newest === 1) return page([asha], { next_cursor: "older" });
        await refresh.promise;
        return page([newest, asha], { next_cursor: "older" });
      }),
    );
    const user = openTeamPage();
    const button = await more();
    comeBack();
    await waitFor(() => expect(asked.newest).toBe(2));
    await user.click(button);
    expect(button).toHaveTextContent(team.loading);
    refresh.resolve(undefined);

    expect(await person("Meera")).toBeInTheDocument();
    expect(await person("Zoya")).toBeInTheDocument();
    expect(asked.newest).toBe(2);
  });

  it("still arrive when a status is changed in the meantime", async () => {
    const tooSlow = Promise.withResolvers<Response>();
    let stored = asha;
    api.use(
      http.get("/api/v1/enquiries", ({ request }) => {
        if (!new URL(request.url).searchParams.has("cursor")) {
          return page([stored], { next_cursor: "older" });
        }
        asked.older += 1;
        return asked.older === 1 ? tooSlow.promise : page([meera]);
      }),
      http.patch(`/api/v1/enquiries/${asha.id}`, () => {
        stored = { ...asha, status: "contacted" };
        return HttpResponse.json(stored);
      }),
    );
    const user = openTeamPage();
    await user.click(await more());
    await waitFor(() => expect(asked.older).toBe(1));
    await user.selectOptions(await statusOf("Asha Verma"), "Contacted");

    expect(await person("Meera")).toBeInTheDocument();
    expect(await statusOf("Asha Verma")).toHaveValue("contacted");
  });

  it("come only when they are asked for, also after a change of the filter", async () => {
    api.use(
      http.get("/api/v1/enquiries", ({ request }) => {
        const query = new URL(request.url).searchParams;
        if (query.has("status")) asked.newest += 1;
        if (!query.has("cursor")) {
          return page([query.has("status") ? newest : asha], { next_cursor: "older" });
        }
        asked.older += 1;
        return page([query.has("status") ? kabir : meera]);
      }),
    );
    const user = openTeamPage();
    await user.click(await more());
    await person("Meera");
    await user.click(screen.getByLabelText("Contacted"));
    await person("Zoya");
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(asked).toEqual({ newest: 1, older: 1 });
    expect(await more()).toBeInTheDocument();
  });

  it("can be asked for again after a failure, and do not come by themselves", async () => {
    api.use(
      http.get("/api/v1/enquiries", ({ request }) => {
        if (!new URL(request.url).searchParams.has("cursor")) {
          asked.newest += 1;
          return page(asked.newest === 1 ? [asha] : [newest, asha], { next_cursor: "older" });
        }
        asked.older += 1;
        return asked.older === 1 ? apiProblem(403, "forbidden") : page([meera]);
      }),
    );
    const user = openTeamPage();
    await user.click(await more());
    expect(await screen.findByText(team.list.failed)).toBeInTheDocument();
    comeBack();
    await person("Zoya");
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(asked.older).toBe(1);

    await user.click(await more());
    expect(await person("Meera")).toBeInTheDocument();
    expect(asked.older).toBe(2);
  });
});

it("are not asked for again and again while the page is hidden", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  let asked = 0;
  answerWith(() => {
    asked += 1;
    return HttpResponse.error();
  });
  const user = openTeamPage();
  await user.click(await more());
  await waitFor(() => expect(asked).toBe(1));
  act(() => focusManager.setFocused(false));
  await act(() => vi.advanceTimersByTimeAsync(10_000));
  expect(asked).toBe(1);

  // The second and last try.
  act(() => focusManager.setFocused(true));
  expect(await screen.findByText(team.list.failed)).toBeInTheDocument();
  expect(asked).toBe(2);
});

describe.each(browsers)("older enquiries, asked for with a tap in %s", (browser) => {
  it("go on where the member reads on, also when the button is gone", async () => {
    answerWith(() => page([meera], { next_cursor: "oldest" }));
    openTeamPage();
    await tap[browser](await more());
    expect(await person("Meera")).toBeInTheDocument();
    expect(await person("Asha Verma")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(meera.phone)).toHaveFocus());

    await tap[browser](await more());
    expect(await person("Kabir")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(kabir.phone)).toHaveFocus());
    expect(screen.queryByRole("button", { name: team.list.more })).not.toBeInTheDocument();
  });

  it("do not take the focus when they come back with another filter", async () => {
    answerWith(() => page([meera]));
    openTeamPage();
    await tap[browser](await more());
    await person("Meera");
    await tap[browser](screen.getByLabelText("Contacted"));
    await person("Zoya");
    await waitFor(() => expect(screen.queryByText("Meera")).not.toBeInTheDocument());
    await tap[browser](screen.getByLabelText("All"));

    expect(await person("Meera")).toBeInTheDocument();
    expect(screen.getByText(meera.phone)).not.toHaveFocus();
  });

  it("do not take the focus from a member who has gone on", async () => {
    const older = Promise.withResolvers<undefined>();
    answerWith(() => older.promise.then(() => page([meera])));
    openTeamPage();
    await tap[browser](await more());
    const status = await statusOf("Asha Verma");
    act(() => status.focus());
    older.resolve(undefined);

    expect(await person("Meera")).toBeInTheDocument();
    expect(status).toHaveFocus();
  });
});
