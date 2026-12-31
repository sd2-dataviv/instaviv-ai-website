import { type MetadataRoute } from "next";
import { env } from "@/lib/env";

/** The team page is not mentioned here. It tells search engines itself to stay away. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
