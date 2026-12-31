import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { team } from "@/content/team";
import { signOut, type TeamMember } from "@/lib/api/team";
import { tellOtherTabs } from "./other-tabs";
import { Problem } from "./problem";
import { TeamBrand } from "./team-card";
import { endSession, forgetOpenQuestion, signOutKey, statusKey } from "./team-client";

/** For a member who closes the window while signing out waits. Nobody is left to see a problem. */
const signOutNow = () => void signOut().catch(() => undefined);

export function TeamHeader({ member }: { member: TeamMember }) {
  const client = useQueryClient();
  const leave = useMutation({
    mutationKey: signOutKey,
    mutationFn: async () => {
      // The API refuses what arrives after the sign-out. No other change begins from now on.
      const changes = client.getMutationCache().findAll({ mutationKey: statusKey });
      window.addEventListener("pagehide", signOutNow);
      const results = await Promise.allSettled(changes.map((change) => change.continue()));
      window.removeEventListener("pagehide", signOutNow);
      // Even when one has failed: the next person at this computer must not see the enquiries.
      await signOut();
      return results.some(({ status }) => status === "rejected");
    },
    onSuccess: async (someUnsaved) => {
      await forgetOpenQuestion(client);
      endSession(client, someUnsaved ? "unsaved" : null);
      tellOtherTabs();
    },
  });
  return (
    <header className="border-b border-sand bg-white">
      <Container className="py-3">
        <div className="flex items-center justify-between gap-x-4">
          <TeamBrand />
          <div className="flex items-center gap-1">
            <span className="text-sm text-muted max-sm:sr-only">{member.full_name}</span>
            <Button
              variant="quiet"
              className="shrink-0"
              busy={leave.isPending}
              onClick={() => !leave.isPending && leave.mutate()}
            >
              {leave.isPending ? team.signOut.leaving : team.signOut.label}
            </Button>
          </div>
        </div>
        <Problem text={leave.isError ? team.signOut.failed : null} />
      </Container>
    </header>
  );
}
