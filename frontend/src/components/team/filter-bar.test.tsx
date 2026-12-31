import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { team } from "@/content/team";
import { saveFile } from "@/lib/save-file";
import { apiProblem, mockApi } from "@/test/server";
import { enquiry, listOf, openTeamPage, signedIn, signIn, signInAndOut } from "./team.fixtures";

vi.mock("@/lib/save-file", () => ({ saveFile: vi.fn() }));

const api = mockApi();
beforeEach(() => {
  vi.mocked(saveFile).mockClear();
  api.use(signedIn, listOf(enquiry()));
});

const csv = (name: string) =>
  new HttpResponse("name\r\nAsha", {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${name}"`,
    },
  });
const downloadButton = () => screen.findByRole("button", { name: team.filter.download });
const savedFiles = () => vi.mocked(saveFile).mock.calls.map(([file]) => file.name);

describe("the CSV file", () => {
  it("contains what the filter shows and has the name that the API gave it", async () => {
    const asked: string[] = [];
    api.use(
      http.get("/api/v1/enquiries/export", ({ request }) => {
        asked.push(new URL(request.url).search);
        return csv("enquiries-2026-12-30.csv");
      }),
    );
    const user = openTeamPage();
    await user.click(await screen.findByLabelText("Contacted"));
    await user.click(await downloadButton());

    await waitFor(() => expect(savedFiles()).toEqual(["enquiries-2026-12-30.csv"]));
    const file = vi.mocked(saveFile).mock.calls[0]?.[0];
    await expect(file?.content.text()).resolves.toBe("name\r\nAsha");
    expect(asked).toEqual(["?status=contacted"]);
  });

  it("is not promised when the download has failed", async () => {
    api.use(http.get("/api/v1/enquiries/export", () => apiProblem(503, "unavailable")));
    const user = openTeamPage();
    await user.click(await downloadButton());
    expect(await screen.findByText(team.filter.downloadFailed)).toBeInTheDocument();
  });

  it("arrives although the member searches in the meantime", async () => {
    const answer = Promise.withResolvers<Response>();
    api.use(
      http.get("/api/v1/enquiries/export", () => answer.promise),
      http.post("/api/v1/enquiries/search", () => HttpResponse.json({ items: [] })),
    );
    const user = openTeamPage();
    await user.click(await downloadButton());
    await user.type(screen.getByLabelText(team.search.label), "Meera{Enter}");
    await waitFor(() => expect(screen.queryByLabelText("Contacted")).not.toBeInTheDocument());

    answer.resolve(csv("late.csv"));
    await waitFor(() => expect(savedFiles()).toEqual(["late.csv"]));
  });

  it("does not stay on a shared computer after the member has signed out", async () => {
    const early = Promise.withResolvers<Response>();
    const answers = [early.promise, Promise.resolve(csv("second.csv"))];
    api.use(
      ...signInAndOut,
      http.get("/api/v1/enquiries/export", () => answers.shift() ?? HttpResponse.error()),
    );
    const user = openTeamPage();
    await user.click(await downloadButton());
    await screen.findByRole("button", { name: team.filter.downloading });
    await user.click(screen.getByRole("button", { name: team.signOut.label }));
    await screen.findByRole("button", { name: team.signIn.submit });
    early.resolve(csv("first.csv"));

    // The second file shows that the first one has had its time.
    await signIn(user);
    await user.click(await downloadButton());
    await waitFor(() => expect(savedFiles()).toContain("second.csv"));
    expect(savedFiles()).toEqual(["second.csv"]);
  });
});
