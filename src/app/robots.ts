import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://lumina.sedsjuniors.sedssl.org";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/auth", "/track", "/submissions"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
