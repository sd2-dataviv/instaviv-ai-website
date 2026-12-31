import { useIsMutating, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Container } from "@/components/ui/section";
import { team } from "@/content/team";
import { type EnquiryFilter, type TeamMember } from "@/lib/api/team";
import { useFocusOnMount } from "@/lib/use-focus-on-mount";
import { searchKey } from "./enquiry-cache";
import { EnquiryOverview } from "./enquiry-overview";
import { SearchForm } from "./search-form";
import { SearchResults } from "./search-results";
import { signOutKey } from "./team-client";
import { TeamHeader } from "./team-header";

/** What a signed-in team member sees. */
export function Enquiries({
  member,
  filter,
  onFilter,
}: {
  member: TeamMember;
  filter: EnquiryFilter;
  onFilter: (filter: EnquiryFilter) => void;
}) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const [searchText, setSearchText] = useState<string | null>(null);
  const client = useQueryClient();
  const isLeaving = useIsMutating({ mutationKey: signOutKey }) > 0;

  function search(text: string | null) {
    setSearchText(text);
    // The same text again: someone may have written in the meantime.
    if (text !== null) void client.invalidateQueries({ queryKey: searchKey(text) });
  }

  return (
    <>
      <TeamHeader member={member} />
      {/* Whatever is chosen while signing out would arrive too late. */}
      <main inert={isLeaving}>
        <Container className="grid grid-cols-1 gap-7 pt-8 pb-20">
          <h1 ref={heading} tabIndex={-1} className="text-title outline-none">
            {team.title}
          </h1>
          <SearchForm searching={searchText !== null} onSearch={search} />
          {searchText === null ? (
            <EnquiryOverview filter={filter} onFilter={onFilter} />
          ) : (
            <SearchResults text={searchText} />
          )}
        </Container>
      </main>
    </>
  );
}
