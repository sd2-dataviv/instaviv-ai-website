import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import { currentMember, type TeamMember } from "@/lib/api/team";

/** What the sign-in form says. `ended`: not by the member. `unsaved`: and a choice is lost. */
export type Notice = "ended" | "unsaved";

export interface Session {
  readonly member: TeamMember | null;
  readonly notice: Notice | null;
}

export const sessionKey = ["session"];
export const enquiriesKey = ["enquiries"];
/** All changes of a status have this key, so that they can be counted and waited for. */
export const statusKey = ["status"];
export const signOutKey = ["sign-out"];

/** No session lasts longer (`SESSION_LIFETIME` in the API). */
const sessionLifetime = 12 * 3_600_000;

/** The email address of whoever is signed in, as far as this tab knows. */
export function signedInAs(client: QueryClient): string | undefined {
  return client.getQueryData<Session>(sessionKey)?.member?.email;
}

/** Shows the enquiries to the member who has just signed in here. */
export async function startSession(client: QueryClient, member: TeamMember) {
  await forgetOpenQuestion(client);
  // A late refusal of what was asked before would look like the end of the new session.
  client.removeQueries({ queryKey: enquiriesKey });
  client.setQueryData<Session>(sessionKey, { member, notice: null });
}

/** Who was signed in before a sign-in or a sign-out does not matter any more after it. */
export function forgetOpenQuestion(client: QueryClient): Promise<void> {
  return client.cancelQueries({ queryKey: sessionKey });
}

/** Goes back to the sign-in form and forgets every enquiry. */
export function endSession(client: QueryClient, reason: Notice | null): Session {
  const before = client.getQueryData<Session>(sessionKey);
  // Several requests can find out at the same time. That a choice is lost matters most.
  const notice = before?.notice === "unsaved" ? before.notice : reason;
  const session: Session = { member: null, notice };
  client.setQueryData(sessionKey, session);
  client.removeQueries({ queryKey: enquiriesKey });
  return session;
}

/** Someone has signed in or out in another tab. Shows nothing until it is known who is here now. */
export function askAgain(client: QueryClient) {
  void client.resetQueries({ queryKey: sessionKey });
  client.removeQueries({ queryKey: enquiriesKey });
}

/** Asks the API who is signed in. That can change in another tab of the same browser. */
export async function loadSession(client: QueryClient, signal: AbortSignal): Promise<Session> {
  const lastAnswer = client.getQueryState(sessionKey)?.dataUpdatedAt ?? 0;
  // After a night in the background, nobody should read the enquiries until the answer arrives.
  if (signedInAs(client) && Date.now() - lastAnswer > sessionLifetime) endSession(client, "ended");
  const member = await currentMember();
  signal.throwIfAborted();
  if (member) return { member, notice: null };
  const before = client.getQueryData<Session>(sessionKey);
  return endSession(client, before?.member ? "ended" : (before?.notice ?? null));
}

/** Holds what the team page has loaded, in memory only. */
export function createTeamClient(): QueryClient {
  // Whichever request finds out that the session is over, the page reacts in the same way.
  const onError = (error: unknown, notice: Notice) => {
    if (error instanceof ApiError && error.status === 401) endSession(client, notice);
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError: (error) => onError(error, "ended") }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, { options }) =>
        onError(error, options.mutationKey === statusKey ? "unsaved" : "ended"),
    }),
    defaultOptions: {
      queries: {
        // Trying again helps against a short interruption, not against a refusal.
        retry: (failures, error) =>
          failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        refetchOnReconnect: true,
        // Without a connection, say so at once instead of waiting for it.
        networkMode: "always",
      },
      mutations: { networkMode: "always" },
    },
  });
  return client;
}
