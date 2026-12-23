import { SITE_SECTIONS, buildSitemap, fetchSitemapEntries } from "@research-homepage/cms";
import { sanityFetch } from "@/sanity/lib/client";
import { siteUrl } from "./site";

const sections = { ...SITE_SECTIONS, teamMember: "/team" };

export default async function sitemap() {
  return buildSitemap(siteUrl, await fetchSitemapEntries(sanityFetch, sections), sections);
}
