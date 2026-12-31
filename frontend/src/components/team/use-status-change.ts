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

/** Where the lists have to be loaded again after the last change. */
const outdated = new WeakSet<QueryClient>();

/** A list that is on its way may have been read too early. It would bring the old status back. */
async function stopLoading(client: QueryClient) {
  if (client.isFetching({ queryKey: enquiriesKey }) > 0) outdated.add(client);
  await client.cancelQueries({ queryKey: enquiriesKey });
}

/** Every change calls this at its end, but until the last one the API does not know them all. */
async function loadAgainAfterLastChange(client: QueryClient) {
  // The one that calls is still counted.
  const isLast = client.isMutating({ mutationKey: statusKey }) === 1;
  await stopLoading(client);
  if (isLast && outdated.delete(client)) {
    await client.invalidateQueries({ queryKey: enquiriesKey });
  }
}

/** Shows the new status at once and takes it back when the API does not accept it. */
export function useStatusChange({ id, status: current }: Enquiry) {
  const client = useQueryClient();
  // Whoever types "cl" for "Closed" chooses "Contacted" on the way. Only the last choice counts.
  const wanted = useRef(current);
  // `isPending` below is as old as the last drawing of the page. Two quick key presses are faster.
  const saving = useRef(false);

  const change = useMutation({
    mutationKey: statusKey,
    mutationFn: async (before: EnquiryStatus) => {
      const member = signedInAs(client);
      // Another member may sign in in another tab while this choice is waiting.
      const isSameMember = () => member !== undefined && signedInAs(client) === member;
      function show(change: Partial<Enquiry>) {
        // The list of the next member is newer than what is known here.
        if (isSameMember()) changeEnquiry(client, id, change);
        else outdated.add(client);
      }
      await stopLoading(client);
      let stored = before;
      try {
        while (wanted.current !== stored) {
          if (!isSameMember()) throw new Error("Chosen by somebody else");
          const saved = await changeStatus(id, wanted.current, stored);
          stored = saved.status;
          show({ ...saved, status: wanted.current });
        }
      } catch (error) {
        show(changeByColleague(error) ?? { status: stored });
        // A refusal is about the session of whoever chose this, not about the next member's.
        if (signedInAs(client) && !isSameMember()) throw new Error("Chosen by somebody else");
        throw error;
      }
    },
    onSettled: () => {
      saving.current = false;
      void loadAgainAfterLastChange(client);
    },
  });

  return {
    saving: change.isPending,
    problem: problemOf(change.error),
    save: (status: EnquiryStatus) => {
      wanted.current = status;
      changeEnquiry(client, id, { status });
      if (saving.current) return;
      saving.current = true;
      change.mutate(current);
    },
  };
}
