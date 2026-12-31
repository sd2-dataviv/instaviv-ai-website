import { z } from "zod";
import { ApiError, request } from "./client";
import { type components } from "./schema";

export type EnquiryCreate = components["schemas"]["EnquiryCreate"];

const receipt = z.object({ id: z.uuid(), received_at: z.string() });

/**
 * Stores an enquiry. The key makes a repeated request harmless: the API stores one enquiry per key.
 * The answer is checked, because visitors see a confirmation only for a stored enquiry.
 */
export async function createEnquiry(enquiry: EnquiryCreate, key: string): Promise<void> {
  const answer = await request<unknown>("/api/v1/enquiries", {
    method: "POST",
    body: enquiry,
    headers: { "Idempotency-Key": key },
  });
  if (!receipt.safeParse(answer).success) throw new ApiError(0, "no_answer");
}
