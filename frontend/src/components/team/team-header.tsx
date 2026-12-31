import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { team } from "@/content/team";
import { signOut, type TeamMember } from "@/lib/api/team";
import { tellOtherTabs } from "./other-tabs";
import { Problem } from "./problem";
import { TeamBrand } from "./team-card";
import { endSession, forgetOpenQuestion, statusKey } from "./team-client";

export function TeamHeader({ member }: { member: TeamMember }) {
  const client = useQueryClient();
  const leave = useMutation({
    mutationFn: async () => {
      // The API refuses what arrives after the sign-out, and nobody would be there to see it.
      const unsaved = client.getMutationCache().findAll({ mutationKey: statusKey });
      await Promise.allSettled(unsaved.map((change) => change.continue()));
      await signOut();
    },
    onSuccess: async () => {
      await forgetOpenQuestion(client);
      endSession(client, false);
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
