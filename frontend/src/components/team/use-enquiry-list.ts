import {
  type InfiniteData,
  keepPreviousData,
  useInfiniteQuery,
  type UseInfiniteQueryResult,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type EnquiryFilter, type EnquiryList, listEnquiries } from "@/lib/api/team";
import { listKey } from "./enquiry-cache";

export type LoadingList = UseInfiniteQueryResult<InfiniteData<EnquiryList, string | null>>;

export function useEnquiryList(filter: EnquiryFilter): LoadingList {
  return useInfiniteQuery({
    queryKey: listKey(filter),
    queryFn: ({ pageParam }) => listEnquiries(filter, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    // The list of the previous filter stays, dimmed, until the new one is there.
    placeholderData: keepPreviousData,
  });
}

interface Wish {
  readonly filter: EnquiryFilter;
  /** What the list had when the member asked for more. */
  readonly pages: number;
  readonly failures: number;
}

/**
 * Loads older enquiries when the member asks for them. That would stop a refresh, and a change of a
 * status stops the loading. So this waits for the one and starts again after the other.
 */
export function useOlderEnquiries(list: LoadingList, filter: EnquiryFilter) {
  const [wish, setWish] = useState<Wish | null>(null);
  const { fetchStatus, hasNextPage, errorUpdateCount: failures, fetchNextPage } = list;
  const pages = list.data?.pages.length ?? 0;
  // After a failure the member sees a message and decides. Nothing should appear later by itself.
  const isOpen = wish?.filter === filter && wish.failures === failures && pages <= wish.pages;
  const loadingOlder = isOpen && hasNextPage;

  useEffect(() => {
    // `paused` is a second try that waits until somebody looks at the page again.
    if (loadingOlder && fetchStatus === "idle") void fetchNextPage();
  }, [loadingOlder, fetchStatus, fetchNextPage]);

  return { loadingOlder, askForOlder: () => setWish({ filter, pages, failures }) };
}
