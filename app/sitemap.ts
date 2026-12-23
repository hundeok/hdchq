import type { MetadataRoute } from "next";
import { FLAGSHIP_APPS, STUDIO } from "@/data/apps";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: STUDIO.hqUrl, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${STUDIO.hqUrl}/studio`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: `${STUDIO.hqUrl}/press`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...FLAGSHIP_APPS.map((app) => ({
      url: `${STUDIO.hqUrl}/apps/${app.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
  ];
}
