import { ApiError, type Download, download, request } from "./client";
import { type components } from "./schema";

/** What signed-in team members can do. The API checks the session on every call. */

type Schemas = components["schemas"];
export type Enquiry = Schemas["EnquiryRead"];
export type EnquiryList = Schemas["EnquiryList"];
export type EnquiryStatus = Schemas["EnquiryStatus"];
export type StatusChange = Schemas["StatusChange"];
export type Course = Schemas["Course"];
export type TeamMember = Schemas["TeamMemberRead"];

export interface EnquiryFilter {
  readonly status: EnquiryStatus | null;
  readonly course: Course | null;
}

/** Null when nobody is signed in. */
export async function currentMember(): Promise<TeamMember | null> {
  try {
    return await request<TeamMember>("/api/v1/sessions/current");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function signIn(credentials: Schemas["SignIn"]): Promise<TeamMember> {
  return request("/api/v1/sessions", { method: "POST", body: credentials });
}

export function signOut(): Promise<void> {
  return request("/api/v1/sessions/current", { method: "DELETE", keepalive: true });
}

/** The token comes from the one-time link. */
export function choosePassword(choice: Schemas["PasswordChoice"]): Promise<void> {
  return request("/api/v1/passwords", { method: "POST", body: choice });
}

/** Only filters go into the address, never a name, a number or an email address. */
function query(values: Record<string, string | null>): string {
  const given = Object.entries(values).filter((entry): entry is [string, string] => !!entry[1]);
  return given.length > 0 ? `?${new URLSearchParams(given)}` : "";
}

export function listEnquiries(filter: EnquiryFilter, cursor: string | null): Promise<EnquiryList> {
  return request(`/api/v1/enquiries${query({ ...filter, cursor })}`);
}

/** The API returns at most this many. */
export const searchLimit = 50;

export async function searchEnquiries(text: string): Promise<Enquiry[]> {
  const body: Schemas["EnquirySearch"] = { text };
  const { items } = await request<Schemas["EnquirySearchResult"]>("/api/v1/enquiries/search", {
    method: "POST",
    body,
  });
  return items;
}

/** `expected` is the status the member saw, so that nobody overwrites a colleague unnoticed. */
export function changeStatus(
  id: string,
  status: EnquiryStatus,
  expected: EnquiryStatus,
): Promise<Enquiry> {
  const body: Schemas["EnquiryStatusUpdate"] = { status, expected_status: expected };
  return request(`/api/v1/enquiries/${id}`, { method: "PATCH", body });
}

export function downloadEnquiries(filter: EnquiryFilter): Promise<Download> {
  return download(`/api/v1/enquiries/export${query({ ...filter })}`);
}
