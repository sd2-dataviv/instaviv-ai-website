import { type InfiniteData, type QueryClient } from "@tanstack/react-query";
import { type Enquiry, type EnquiryFilter, type EnquiryList } from "@/lib/api/team";
import { enquiriesKey } from "./team-client";

const lists = [...enquiriesKey, "list"];
const searches = [...enquiriesKey, "search"];

export const listKey = (filter: EnquiryFilter) => [...lists, filter];
export const searchKey = (text: string) => [...searches, text];

export type LoadedPages = InfiniteData<EnquiryList, string | null>;

/** Changes one enquiry in the loaded pages and keeps the number of new ones right. */
export function changeInPages(
  loaded: LoadedPages,
  id: string,
  change: Partial<Enquiry>,
): LoadedPages {
  let newOnes = 0;
  const pages = loaded.pages.map((page) => ({
    ...page,
    items: page.items.map((enquiry) => {
      if (enquiry.id !== id) return enquiry;
      const changed = { ...enquiry, ...change };
      newOnes += Number(changed.status === "new") - Number(enquiry.status === "new");
      return changed;
    }),
  }));
  return {
    ...loaded,
    pages: pages.map((page) => ({ ...page, new_count: page.new_count + newOnes })),
  };
}

/** Changes one enquiry wherever the page shows it. */
export function changeEnquiry(client: QueryClient, id: string, change: Partial<Enquiry>) {
  client.setQueriesData<LoadedPages>(
    { queryKey: lists },
    (loaded) => loaded && changeInPages(loaded, id, change),
  );
  client.setQueriesData<Enquiry[]>({ queryKey: searches }, (found) =>
    found?.map((enquiry) => (enquiry.id === id ? { ...enquiry, ...change } : enquiry)),
  );
}
