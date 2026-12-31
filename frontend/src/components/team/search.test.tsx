import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { team } from "@/content/team";
import { type Enquiry } from "@/lib/api/team";
import { apiProblem, mockApi } from "@/test/server";
import { comeBack, enquiry, listOf, openTeamPage, signedIn, statusOf } from "./team.fixtures";

const api = mockApi();
const texts = team.search;
beforeEach(() => api.use(signedIn, listOf(enquiry())));

/** The API answers searches and remembers the requests. */
function answerSearch(answer: () => Response) {
  const received: { address: string; body: unknown }[] = [];
  api.use(
    http.post("/api/v1/enquiries/search", async ({ request }) => {
      received.push({ address: request.url, body: await request.json() });
      return answer();
    }),
  );
  return received;
}
const found = (...items: Enquiry[]) => HttpResponse.json({ items });

async function searchFor(text: string) {
  const user = openTeamPage();
  await screen.findByRole("heading", { name: "Asha Verma" });
  await user.type(screen.getByLabelText(texts.label), `${text}{Enter}`);
  return user;
}

describe("finding someone", () => {
  it("shows who matches and leads back to all enquiries", async () => {
    const received = answerSearch(() => found(enquiry({ name: "Meera" })));
    const user = await searchFor(" 98765 ");

    expect(await screen.findByText("1 found for “98765”")).toBeInTheDocument();
    expect(await statusOf("Meera")).toBeInTheDocument();
    expect(screen.queryByText("Asha Verma")).not.toBeInTheDocument();
    expect(received).toHaveLength(1);
    expect(received[0]?.body).toEqual({ text: "98765" });

    await user.click(screen.getByRole("button", { name: texts.back }));
    expect(await screen.findByRole("heading", { name: "Asha Verma" })).toBeInTheDocument();
    expect(screen.getByLabelText(texts.label)).toHaveValue("");
    expect(screen.getByLabelText(texts.label)).toHaveFocus();
  });

  it("keeps the text out of every address", async () => {
    const received = answerSearch(() => found());
    await searchFor("asha@example.com");
    await screen.findByText("Nobody found for “asha@example.com”.");
    expect(received[0]?.address).not.toContain("asha");
    expect(window.location.href).not.toContain("asha");
  });

  it("says when there may be more than it shows", async () => {
    answerSearch(() => found(...Array.from({ length: 50 }, () => enquiry())));
    await searchFor("asha");
    expect(await screen.findByText(/The newest 50 for “asha”/)).toBeInTheDocument();
  });

  it("asks for at least two characters", async () => {
    const received = answerSearch(() => found());
    await searchFor(" a ");
    expect(screen.getByLabelText(texts.label)).toHaveAccessibleDescription(texts.tooShort);
    expect(received).toHaveLength(0);
  });

  it("looks again when the same text is searched for again", async () => {
    const answers = [() => found(), () => found(enquiry({ name: "Meera" }))];
    answerSearch(() => answers.shift()?.() ?? HttpResponse.error());
    const user = await searchFor("meera");
    expect(await screen.findByText("Nobody found for “meera”.")).toBeInTheDocument();
    // She has just sent the form, while she is on the phone.
    await user.click(screen.getByRole("button", { name: texts.submit }));
    expect(await screen.findByText("1 found for “meera”")).toBeInTheDocument();
  });

  it("says when the result may be out of date", async () => {
    const answers = [() => found(enquiry({ name: "Meera" })), () => apiProblem(403, "forbidden")];
    answerSearch(() => answers.shift()?.() ?? HttpResponse.error());
    await searchFor("meera");
    await screen.findByText("1 found for “meera”");
    comeBack();
    expect(await screen.findByText(team.list.notFresh)).toBeInTheDocument();
    expect(await statusOf("Meera")).toBeInTheDocument();
  });

  it("offers to try again after a problem", async () => {
    const answers = [() => apiProblem(403, "forbidden"), () => found(enquiry({ name: "Meera" }))];
    answerSearch(() => answers.shift()?.() ?? HttpResponse.error());
    const user = await searchFor("meera");
    await user.click(await screen.findByRole("button", { name: team.retry }));
    expect(await screen.findByText("1 found for “meera”")).toBeInTheDocument();
  });
});
