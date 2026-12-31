import { z } from "zod";

/** Longer than a slow phone connection needs, short enough that nobody waits without an answer. */
const patience = 20_000;
/** A file with all enquiries may be large. */
const patienceForFiles = 120_000;

/** Every problem with the API arrives as this one type. */
export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when no usable answer arrived. */
    readonly status: number,
    /** Code from the API's error format, for example `status_changed`. */
    readonly code: string,
    readonly details: unknown = null,
  ) {
    super(`${status} ${code}`);
    this.name = "ApiError";
  }
}

const errorBody = z.object({ error: z.object({ code: z.string(), details: z.unknown() }) });

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  /** The request arrives even when the page is closed right after it. */
  keepalive?: boolean;
}

type ApiPath = `/api/v1/${string}`;

/**
 * Sends a request to our own API and reads the answer. The address has no host, because website and
 * API share one (docs/ARCHITECTURE.md).
 */
async function send<T>(
  path: ApiPath,
  { method = "GET", body, headers, keepalive }: RequestOptions,
  read: (response: Response) => Promise<T>,
  limit = patience,
): Promise<T> {
  let response: Response;
  let answer: T | undefined;
  let problem: unknown;
  try {
    response = await fetch(path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      keepalive,
      signal: AbortSignal.timeout(limit),
    });
    if (response.ok) answer = await read(response);
    else problem = await response.json().catch(() => null);
  } catch {
    // No connection, too slow, or not what was asked for, such as the sign-in page of a public Wi-Fi.
    throw new ApiError(0, "no_answer");
  }
  if (response.ok) return answer as T;
  const known = errorBody.safeParse(problem).data;
  throw new ApiError(response.status, known?.error.code ?? "unknown", known?.error.details);
}

/** For answers in JSON. The type parameter names the schema from `schema.ts`, `void` means 204. */
export function request<T>(path: ApiPath, options: RequestOptions = {}): Promise<T> {
  return send(path, options, (response) =>
    response.status === 204 ? Promise.resolve(undefined as T) : (response.json() as Promise<T>),
  );
}

export interface Download {
  readonly content: Blob;
  readonly name: string;
}

export function download(path: ApiPath): Promise<Download> {
  return send(
    path,
    {},
    async (response) => ({
      content: await response.blob(),
      name: /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? "",
    }),
    patienceForFiles,
  );
}
