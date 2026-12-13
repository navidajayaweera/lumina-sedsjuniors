import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://lumina.sedsjuniors.sedssl.org";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/overview", "/rules", "/gallery", "/submit", "/team"];
  const lastModified = new Date();

  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
