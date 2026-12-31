import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { team } from "@/content/team";
import { apiProblem, mockApi } from "@/test/server";
import { comeBack, enquiry, listOf, openTeamPage, page, signedIn, statusOf } from "./team.fixtures";

const api = mockApi();
beforeEach(() => api.use(signedIn));

const person = (name: string) => screen.findByRole("heading", { name });

describe("the list of enquiries", () => {
  it("shows who asked, how to reach them, the course, the time in India and the campaign", async () => {
    api.use(
      listOf(
        enquiry({ utm_source: "instagram", utm_campaign: "start" }),
        enquiry({ name: "Meera", course: "not-sure", preferred_language: "other" }),
      ),
    );
    openTeamPage();

    const row = within((await person("Asha Verma")).closest("li") ?? document.body);
    expect(row.getByRole("link", { name: "+919876543210" })).toHaveAttribute(
      "href",
      "tel:+919876543210",
    );
    expect(row.getByRole("link", { name: "asha@example.com" })).toHaveAttribute(
      "href",
      "mailto:asha@example.com",
    );
    expect(row.getByText("AI Beginner")).toBeInTheDocument();
    expect(row.getByText("Would like to learn in Hindi")).toBeInTheDocument();
    expect(row.getByText(/30 Dec 2026, 9:05/)).toBeInTheDocument();
    expect(row.getByText("instagram · start")).toBeInTheDocument();

    const other = within((await person("Meera")).closest("li") ?? document.body);
    expect(other.getByText("Not sure yet")).toBeInTheDocument();
    expect(other.getByText("Would like to learn in another language")).toBeInTheDocument();
  });

  it("filters by status and course, and counts the new ones", async () => {
    const asked: Record<string, string>[] = [];
    api.use(
      http.get("/api/v1/enquiries", ({ request }) => {
        const query = Object.fromEntries(new URL(request.url).searchParams);
        asked.push(query);
        return query.status === "enrolled"
          ? page([enquiry({ name: "Meera", status: "enrolled" })], { new_count: 7 })
          : page([enquiry()], { new_count: 7 });
      }),
    );
    const user = openTeamPage();
    await person("Asha Verma");
    expect(screen.getByLabelText("All")).toBeChecked();
    expect(screen.getByLabelText("New (7)")).not.toBeChecked();

    await user.click(screen.getByLabelText("Enrolled"));
    await person("Meera");
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(team.filter.course), "AI for Kids");
    await waitFor(() => expect(asked).toHaveLength(3));
    await user.selectOptions(screen.getByLabelText(team.filter.course), team.filter.allCourses);
    await user.click(screen.getByLabelText("All"));
    expect(asked.slice(0, 3)).toEqual([
      {},
      { status: "enrolled" },
      { status: "enrolled", course: "ai-for-kids" },
    ]);
  });

  it("does not let the old list be changed while the next one is loading", async () => {
    const next = Promise.withResolvers<Response>();
    api.use(
      http.get("/api/v1/enquiries", ({ request }) =>
        request.url.includes("?") ? next.promise : page([enquiry()]),
      ),
    );
    const user = openTeamPage();
    const status = await statusOf("Asha Verma");
    expect(status.closest("[inert]")).toBeNull();
    await user.click(screen.getByLabelText("Contacted"));
    // A change would stop the loading for good.
    await waitFor(() => expect(status.closest("[inert]")).not.toBeNull());

    next.resolve(page([enquiry({ name: "Meera", status: "contacted" })]));
    expect((await statusOf("Meera")).closest("[inert]")).toBeNull();
  });

  it("is refreshed when the member comes back, and says when that fails", async () => {
    const answers = [
      () => page([enquiry()]),
      () => page([enquiry({ name: "Meera" }), enquiry()]),
      () => apiProblem(403, "forbidden"),
    ];
    api.use(http.get("/api/v1/enquiries", () => answers.shift()?.() ?? HttpResponse.error()));
    openTeamPage();
    await person("Asha Verma");

    comeBack();
    expect(await person("Meera")).toBeInTheDocument();
    comeBack();
    expect(await screen.findByText(team.list.notFresh)).toBeInTheDocument();
    expect(await person("Meera")).toBeInTheDocument();
  });

  it("says when there are no enquiries at all", async () => {
    api.use(listOf());
    openTeamPage();
    expect(await screen.findByText(team.list.empty)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: team.list.showAll })).not.toBeInTheDocument();
  });

  it("offers the way back when nothing matches the filter", async () => {
    const asha = enquiry();
    api.use(
      http.get("/api/v1/enquiries", ({ request }) =>
        page(new URL(request.url).search ? [] : [asha]),
      ),
    );
    const user = openTeamPage();
    await person("Asha Verma");
    await user.click(screen.getByLabelText("Closed"));
    expect(await screen.findByText(team.list.noMatch)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: team.list.showAll }));
    expect(await person("Asha Verma")).toBeInTheDocument();
    expect(screen.getByLabelText("All")).toBeChecked();
  });

  it("offers to try again when it could not be loaded", async () => {
    let broken = true;
    api.use(
      http.get("/api/v1/enquiries", () =>
        broken ? apiProblem(403, "forbidden") : page([enquiry()]),
      ),
    );
    const user = openTeamPage();
    expect(await screen.findByText(team.list.failed)).toBeInTheDocument();
    broken = false;
    await user.click(screen.getByRole("button", { name: team.retry }));
    expect(await person("Asha Verma")).toBeInTheDocument();
  });
});
