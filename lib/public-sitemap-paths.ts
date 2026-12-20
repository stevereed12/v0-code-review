import { SAMPLE_BRIEF_PATH, articles } from "./growth"

export const publicSitemapPaths: readonly string[] = [
  "/",
  "/research",
  "/the-tape-and-the-thesis",
  "/privacy",
  "/terms",
  "/contact",
  SAMPLE_BRIEF_PATH,
  ...articles.map((article) => `/research/${article.slug}`),
]
