import type { MetadataRoute } from "next";
import { LEGAL, LEGAL_LINKS } from "@/lib/legal";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://taskquay.com";
  const now = new Date();

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...LEGAL_LINKS.map(({ href }) => ({
      url: `${baseUrl}${href}`,
      lastModified: new Date(LEGAL.updated),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
