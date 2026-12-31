"use client";

import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { team } from "@/content/team";
import { type EnquiryFilter } from "@/lib/api/team";
import { Enquiries } from "./enquiries";
import { listenToOtherTabs } from "./other-tabs";
import { LoadProblem, problemText } from "./problem";
import { SignInForm } from "./sign-in-form";
import { TeamCard } from "./team-card";
import { askAgain, createTeamClient, loadSession, sessionKey } from "./team-client";

/** Without an answer for so long, nobody knows whether the session still counts. */
const patience = 15 * 60_000;

export function TeamApp() {
  const [client] = useState(createTeamClient);
  useEffect(() => {
    return listenToOtherTabs(() => askAgain(client));
  }, [client]);
  return (
    <QueryClientProvider client={client}>
      <SessionGate />
    </QueryClientProvider>
  );
}

/** Hiding the list from others is a convenience. The API protects the data. */
function SessionGate() {
  // Kept here, so that a member finds the same filter after signing in again.
  const [filter, setFilter] = useState<EnquiryFilter>({ status: null, course: null });
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: ({ client, signal }) => loadSession(client, signal),
    staleTime: Infinity,
    // Someone else may have signed in in another tab. Changes are recorded under that name.
    refetchOnWindowFocus: "always",
    refetchOnMount: "always",
    // The session can also end while the page stays open: after 12 hours, or by a command.
    refetchInterval: ({ state }) => (state.data?.member ? 60_000 : false),
  });

  if (session.isPending) {
    return (
      <main className="grid min-h-dvh place-items-center">
        <p role="status">{team.loading}</p>
      </main>
    );
  }
  // Shorter interruptions change nothing on the page. The list says so itself when it is not fresh.
  const unknownFor = session.isRefetchError ? session.errorUpdatedAt - session.dataUpdatedAt : 0;
  if (session.isLoadingError || unknownFor > patience) {
    return (
      <TeamCard title={team.brand}>
        <LoadProblem
          text={problemText(session.error)}
          retrying={session.isFetching}
          onRetry={session.refetch}
        />
      </TeamCard>
    );
  }
  const { member, notice } = session.data;
  if (!member) return <SignInForm notice={notice} />;
  // Another member starts afresh, also when the answer comes before the page has been drawn again.
  return <Enquiries key={member.email} member={member} filter={filter} onFilter={setFilter} />;
}
