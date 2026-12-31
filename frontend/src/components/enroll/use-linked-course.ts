import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { type EnquiryInput, isEnquiryCourse } from "@/lib/enquiry";
import { noCourse } from "@/lib/enquiry-draft";

/** Reads the course from the link. A link with an unknown course must not end in an error. */
export function useLinkedCourse(): EnquiryInput["course"] {
  const inAddress = useSearchParams().get("course");
  const path = usePathname();
  const [ownPath] = useState(path);
  const [inLink, setInLink] = useState(inAddress);
  // Next.js keeps this page when the visitor leaves it, and tells it the address of the next page.
  if (path === ownPath && inAddress !== inLink) setInLink(inAddress);
  if (inLink === null) return noCourse;
  return isEnquiryCourse(inLink) ? inLink : "not-sure";
}
