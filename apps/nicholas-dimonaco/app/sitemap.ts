import { buildSitemap, fetchSitemapEntries } from "@research-homepage/cms";
import { sanityFetch } from "@/sanity/lib/client";
import { siteUrl } from "./site";

export default async function sitemap() {
  return buildSitemap(siteUrl, await fetchSitemapEntries(sanityFetch));
}
