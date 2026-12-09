import type { MetadataRoute } from "next";
import { SITE_URL } from "./(helpers)/profile";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/crochet/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
