import { z } from "zod";

/**
 * Public settings, fixed when the site is built. Next.js replaces each `process.env.NEXT_PUBLIC_*`
 * by its value, so they have to be written out. An empty value means "not set".
 */
const optional = (pattern: RegExp) =>
  z
    .string()
    .regex(pattern)
    .or(z.literal(""))
    .optional()
    .transform((value) => value || undefined);

const schema = z.object({
  siteUrl: z.url({ protocol: /^https?$/ }).transform((value) => new URL(value).origin),
  gaId: optional(/^G-[A-Z0-9]+$/),
  gtmId: optional(/^GTM-[A-Z0-9]+$/),
});

export const env = schema.parse({
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  gaId: process.env.NEXT_PUBLIC_GA_ID,
  gtmId: process.env.NEXT_PUBLIC_GTM_ID,
});
