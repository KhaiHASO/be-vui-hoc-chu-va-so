import type { MetadataRoute } from "next";

const BASE_URL = "https://bevuihocchuvaso.site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/?cat=letters&mode=flashcard", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/?cat=letters&mode=writing", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/?cat=letters&mode=grader", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/?cat=letters&mode=workbook", priority: 0.9, changeFrequency: "monthly" as const },
    { path: "/?cat=letters&mode=strokes", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/?cat=letters&mode=digraphs", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/?cat=numbers&mode=card", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/?cat=numbers&mode=counting", priority: 0.85, changeFrequency: "monthly" as const },
    { path: "/?cat=numbers&mode=writing", priority: 0.85, changeFrequency: "monthly" as const },
    { path: "/?cat=numbers&mode=bonds", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/?cat=numbers&mode=guide", priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/?cat=hk1&mode=toan", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/?cat=hk1&mode=tieng_viet", priority: 0.95, changeFrequency: "weekly" as const },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" as const },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" as const },
  ];

  return routes.map((r) => ({
    url: `${BASE_URL}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
