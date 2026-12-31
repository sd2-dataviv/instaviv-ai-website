import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { apiProblem, mockApi } from "@/test/server";
import { ApiError, download, request } from "./client";

const api = mockApi();
const answer = (response: () => Response) => api.use(http.all("/api/v1/test", response));

describe("requests to the API", () => {
  it("send and read JSON", async () => {
    api.use(
      http.post("/api/v1/test", async ({ request: received }) =>
        HttpResponse.json({
          body: await received.json(),
          type: received.headers.get("Content-Type"),
          key: received.headers.get("Idempotency-Key"),
        }),
      ),
    );
    await expect(
      request("/api/v1/test", {
        method: "POST",
        body: { a: 1 },
        headers: { "Idempotency-Key": "k" },
      }),
    ).resolves.toEqual({ body: { a: 1 }, type: "application/json", key: "k" });
  });

  it("accept an answer without content", async () => {
    answer(() => new HttpResponse(null, { status: 204 }));
    await expect(request("/api/v1/test", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it.each([
    [
      "an error of the API",
      () => apiProblem(409, "status_changed", { status: "closed" }),
      new ApiError(409, "status_changed", { status: "closed" }),
    ],
    [
      "an error page of the web server",
      () => HttpResponse.html("<h1>502</h1>", { status: 502 }),
      new ApiError(502, "unknown"),
    ],
    ["a lost connection", () => HttpResponse.error(), new ApiError(0, "no_answer")],
    [
      "the sign-in page of a public Wi-Fi",
      () => HttpResponse.html("<h1>Welcome</h1>"),
      new ApiError(0, "no_answer"),
    ],
  ])("turn %s into an ApiError", async (_case, response, error) => {
    answer(response);
    const caught: unknown = await request("/api/v1/test").catch((reason: unknown) => reason);
    expect(caught).toBeInstanceOf(ApiError);
    expect(caught).toMatchObject({ status: error.status, code: error.code });
    if (error.details) expect(caught).toHaveProperty("details", error.details);
  });

  it("wait longer for a file than for anything else", async () => {
    const limit = vi.spyOn(AbortSignal, "timeout");
    onTestFinished(() => limit.mockRestore());
    answer(() => HttpResponse.text("a,b"));
    await download("/api/v1/test");
    await request("/api/v1/test").catch(() => null);
    expect(limit.mock.calls).toEqual([[120_000], [20_000]]);
  });

  it("report a failed download instead of saving the error as a file", async () => {
    answer(() => apiProblem(401, "unauthenticated"));
    await expect(download("/api/v1/test")).rejects.toMatchObject({ status: 401 });
  });
});
