import type { MetadataRoute } from "next"
import { SITE_ORIGIN } from "@/lib/growth"
import { publicSitemapPaths } from "@/lib/public-sitemap-paths"

export default function sitemap(): MetadataRoute.Sitemap {
  return publicSitemapPaths.map((path) => ({ url: SITE_ORIGIN + path }))
}
