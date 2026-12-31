import { Button } from "@/components/ui/button";
import { team } from "@/content/team";
import { type EnquiryFilter, type EnquiryList } from "@/lib/api/team";
import { cx } from "@/lib/cx";
import { EnquiryRows } from "./enquiry-rows";
import { FilterBar } from "./filter-bar";
import { LoadProblem, Problem } from "./problem";
import { type LoadingList, useEnquiryList, useOlderEnquiries } from "./use-enquiry-list";
import { useFocusOnAdded } from "./use-focus-on-added";

const texts = team.list;
const everything: EnquiryFilter = { status: null, course: null };

interface OverviewProps {
  filter: EnquiryFilter;
  onFilter: (filter: EnquiryFilter) => void;
}

/** All enquiries that match the filter, newest first. Refreshed when the member comes back. */
export function EnquiryOverview({ filter, onFilter }: OverviewProps) {
  const list = useEnquiryList(filter);
  return (
    <div className="grid grid-cols-1 gap-6">
      <FilterBar
        filter={filter}
        newCount={list.data?.pages.at(-1)?.new_count}
        onFilter={onFilter}
      />
      <LoadedList list={list} filter={filter} onFilter={onFilter} />
    </div>
  );
}

function LoadedList({ list, filter, onFilter }: OverviewProps & { list: LoadingList }) {
  if (list.isPending) return <p role="status">{team.loading}</p>;
  if (list.isLoadingError) {
    return <LoadProblem text={texts.failed} retrying={list.isFetching} onRetry={list.refetch} />;
  }

  const { pages } = list.data;
  if (pages.every((page) => page.items.length === 0)) {
    const filtered = filter.status !== null || filter.course !== null;
    return (
      <div role="status" className="rounded-card bg-white p-8 text-center shadow-card">
        <p>{filtered ? texts.noMatch : texts.empty}</p>
        {filtered && (
          <Button variant="quiet" className="mt-3" onClick={() => onFilter(everything)}>
            {texts.showAll}
          </Button>
        )}
      </div>
    );
  }

  return <LoadedPages list={list} filter={filter} pages={pages} />;
}

function LoadedPages({
  list,
  filter,
  pages,
}: {
  list: LoadingList;
  filter: EnquiryFilter;
  pages: readonly EnquiryList[];
}) {
  const { rows, button, noteAsked } = useFocusOnAdded(filter, pages);
  const { loadingOlder, askForOlder } = useOlderEnquiries(list, filter);
  function showOlder() {
    if (loadingOlder) return;
    noteAsked();
    askForOlder();
  }
  return (
    <div
      ref={rows}
      aria-busy={list.isPlaceholderData}
      // Nobody can change the old list while the next one is loading. That would stop the loading.
      inert={list.isPlaceholderData}
      className={cx("transition-opacity", list.isPlaceholderData && "opacity-50")}
    >
      <Problem text={list.isRefetchError ? texts.notFresh : null} />
      <EnquiryRows enquiries={pages.flatMap((page) => page.items)} />
      <Problem text={list.isFetchNextPageError ? texts.failed : null} />
      {list.hasNextPage && (
        <Button ref={button} variant="secondary" className="mt-6" onClick={showOlder}>
          {loadingOlder ? team.loading : texts.more}
        </Button>
      )}
    </div>
  );
}
