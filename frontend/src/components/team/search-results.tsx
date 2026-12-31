import { useQuery } from "@tanstack/react-query";
import { team } from "@/content/team";
import { searchEnquiries, searchLimit } from "@/lib/api/team";
import { fill } from "@/lib/text";
import { searchKey } from "./enquiry-cache";
import { EnquiryRows } from "./enquiry-rows";
import { LoadProblem, Problem } from "./problem";

const texts = team.search;

function summary(text: string, count: number): string {
  if (count === 0) return fill(texts.nothing, { text });
  if (count === 1) return fill(texts.foundOne, { text });
  return fill(count < searchLimit ? texts.found : texts.many, { text, count });
}

export function SearchResults({ text }: { text: string }) {
  const found = useQuery({
    queryKey: searchKey(text),
    queryFn: () => searchEnquiries(text),
  });
  if (found.isLoadingError) {
    return (
      <LoadProblem text={team.list.failed} retrying={found.isFetching} onRetry={found.refetch} />
    );
  }
  return (
    <div className="grid grid-cols-1 gap-5">
      <p role="status" className="font-semibold break-words">
        {found.data ? summary(text, found.data.length) : team.loading}
      </p>
      <Problem text={found.isRefetchError ? team.list.notFresh : null} />
      {found.data && found.data.length > 0 && <EnquiryRows enquiries={found.data} />}
    </div>
  );
}
