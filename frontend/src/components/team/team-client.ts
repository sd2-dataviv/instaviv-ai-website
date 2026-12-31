import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import { currentMember, type TeamMember } from "@/lib/api/team";

export interface Session {
  readonly member: TeamMember | null;
  /** The API has ended the session while the page was open. */
  readonly ended: boolean;
}

export const sessionKey = ["session"];
export const enquiriesKey = ["enquiries"];
/** All changes of a status have this key, so that they can be counted and waited for. */
export const statusKey = ["status"];

/** The email address of whoever is signed in, as far as this tab knows. */
export function signedInAs(client: QueryClient): string | undefined {
  return client.getQueryData<Session>(sessionKey)?.member?.email;
}

/** Shows the enquiries to the member who has just signed in here. */
export async function startSession(client: QueryClient, member: TeamMember) {
  await forgetOpenQuestion(client);
  client.setQueryData<Session>(sessionKey, { member, ended: false });
}

/** Who was signed in before a sign-in or a sign-out does not matter any more after it. */
export function forgetOpenQuestion(client: QueryClient): Promise<void> {
  return client.cancelQueries({ queryKey: sessionKey });
}

/** Goes back to the sign-in form and forgets every enquiry. */
export function endSession(client: QueryClient, ended: boolean) {
  client.setQueryData<Session>(sessionKey, { member: null, ended });
  client.removeQueries({ queryKey: enquiriesKey });
}

/** Asks the API who is signed in. That can change in another tab of the same browser. */
export async function loadSession(client: QueryClient, signal: AbortSignal): Promise<Session> {
  const member = await currentMember();
  signal.throwIfAborted();
  if (member) return { member, ended: false };
  const before = client.getQueryData<Session>(sessionKey);
  const ended = Boolean(before?.member ?? before?.ended);
  endSession(client, ended);
  return { member: null, ended };
}

/** Holds what the team page has loaded, in memory only. */
export function createTeamClient(): QueryClient {
  // Whichever request finds out that the session is over, the page reacts in the same way.
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) endSession(client, true);
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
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
