import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api",
          "/auth",
          "/login",
          "/reset-password",
          "/submissions",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
