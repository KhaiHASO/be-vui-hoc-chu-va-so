import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ],
    sitemap: "https://bevuihocchuvaso.site/sitemap.xml",
    host: "https://bevuihocchuvaso.site",
  };
}
