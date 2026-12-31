import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { z } from "zod";
import { team } from "@/content/team";
import { ApiError } from "@/lib/api/client";
import { changeStatus, type Enquiry, type EnquiryStatus, type StatusChange } from "@/lib/api/team";
import { fill } from "@/lib/text";
import { changeEnquiry } from "./enquiry-cache";
import { statuses } from "./options";
import { enquiriesKey, signedInAs, statusKey } from "./team-client";

const statusChange = z.object({
  status: z.enum(statuses),
  status_changed_by: z.string().nullable(),
  status_changed_at: z.string().nullable(),
});

/** What a colleague has chosen in the meantime. */
function changeByColleague(error: unknown): StatusChange | undefined {
  if (!(error instanceof ApiError) || error.status !== 409) return undefined;
  return statusChange.safeParse(error.details).data;
}

function problemOf(error: Error | null): string | null {
  if (!error) return null;
  const theirs = changeByColleague(error);
  if (theirs) {
    return fill(team.row.conflict, {
      who: theirs.status_changed_by ?? team.row.formerMember,
      status: team.statuses[theirs.status],
    });
  }
  return error instanceof ApiError && error.status === 404 ? team.row.gone : team.row.failed;
}

/** Where a change has stopped a refresh. It is done again, because it may also bring new enquiries. */
const refreshStopped = new WeakSet<QueryClient>();

/** One that is already on its way would bring the old status back. */
async function stopRefresh(client: QueryClient) {
  if (client.isFetching({ queryKey: enquiriesKey }) > 0) refreshStopped.add(client);
  await client.cancelQueries({ queryKey: enquiriesKey });
}

/** Each change calls this, but only the last one refreshes. Until then the API does not know them all. */
function refreshAfterLastChange(client: QueryClient) {
  const isLast = client.isMutating({ mutationKey: statusKey }) === 1;
  if (!isLast) return;
  // One that has started in the meantime may have read the old status as well.
  const outdated = client.isFetching({ queryKey: enquiriesKey }) > 0;
  if (refreshStopped.delete(client) || outdated) {
    void client.invalidateQueries({ queryKey: enquiriesKey });
  }
}

/** Shows the new status at once and takes it back when the API does not accept it. */
export function useStatusChange({ id, status: current }: Enquiry) {
  const client = useQueryClient();
  const show = (change: Partial<Enquiry>) => changeEnquiry(client, id, change);
  // Whoever types "cl" for "Closed" chooses "Contacted" on the way. Only the last choice counts.
  const wanted = useRef(current);
  // `isPending` below is as old as the last drawing of the page. Two quick key presses are faster.
  const saving = useRef(false);

  const change = useMutation({
    mutationKey: statusKey,
    mutationFn: async (before: EnquiryStatus) => {
      const member = signedInAs(client);
      await stopRefresh(client);
      let stored = before;
      try {
        while (wanted.current !== stored) {
          // Another member may have signed in in another tab while this choice was waiting.
          if (signedInAs(client) !== member) throw new Error("Chosen by somebody else");
          const saved = await changeStatus(id, wanted.current, stored);
          stored = saved.status;
          show({ ...saved, status: wanted.current });
        }
      } catch (error) {
        show(changeByColleague(error) ?? { status: stored });
        throw error;
      }
    },
    onSettled: () => {
      saving.current = false;
      refreshAfterLastChange(client);
    },
  });

  return {
    saving: change.isPending,
    problem: problemOf(change.error),
    save: (status: EnquiryStatus) => {
      wanted.current = status;
      show({ status });
      if (saving.current) return;
      saving.current = true;
      change.mutate(current);
    },
  };
}
