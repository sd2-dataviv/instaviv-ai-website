import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vitest";

/**
 * Stands in for the API. A test that sends a request nobody expects fails, so no test can reach a
 * real server by accident.
 */
export function mockApi() {
  const server = setupServer();
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
  return server;
}

/** An error answer in the format of our API. */
export function apiProblem(status: number, code: string, details: unknown = {}): Response {
  return HttpResponse.json(
    { error: { code, message: "For developers", details }, request_id: "test" },
    { status },
  );
}
