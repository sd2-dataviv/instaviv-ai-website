"use client";

import { TeamCard } from "@/components/team/team-card";
import { Button } from "@/components/ui/button";
import { team } from "@/content/team";

export default function TeamError({ retry }: { retry: () => void }) {
  return (
    <TeamCard title={team.serverProblem}>
      <Button onClick={retry}>{team.retry}</Button>
    </TeamCard>
  );
}
