import type { MetadataRoute } from "next";
import { STUDIO } from "@/data/apps";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${STUDIO.hqUrl}/sitemap.xml`,
  };
}
