import type { Metadata, MetadataRoute } from "next";
import type { ContactInfo } from "../types";
import type { createSanityClient } from "./client";
import { safeUrl } from "./security";

type SanityFetch = ReturnType<typeof createSanityClient>["sanityFetch"];

/** Content types that have a list page. A site with a /team page adds `teamMember`. */
export const SITE_SECTIONS: Record<string, string> = {
  publication: "/publications",
  project: "/projects",
  conference: "/conferences",
  dataset: "/datasets",
  tool: "/tools",
  blog: "/blog",
  news: "/news",
};

/** Types whose entries also have their own page, at `<list page>/<slug>`. */
const DETAIL_TYPES = new Set(["project", "conference", "dataset", "blog", "news"]);

export interface SitemapEntry {
  type: string;
  slug: string | null;
  updatedAt: string;
}

export function fetchSitemapEntries(sanityFetch: SanityFetch, sections = SITE_SECTIONS) {
  return sanityFetch<SitemapEntry[]>({
    query: `*[_type in $types && draft != true] | order(_type asc, _createdAt asc) {
  "type": _type, "slug": slug.current, "updatedAt": _updatedAt
}`,
    params: { types: ["homePage", ...Object.keys(sections)] },
  });
}

/** The homepage, each list page that has content, and each detail page. */
export function buildSitemap(
  siteUrl: string,
  entries: SitemapEntry[],
  sections = SITE_SECTIONS,
): MetadataRoute.Sitemap {
  const url = (path: string) => new URL(path, siteUrl).href;
  const newest = (items: SitemapEntry[]) => items.map((item) => item.updatedAt).sort().at(-1);
  const ofType = (type: string) => entries.filter((entry) => entry.type === type);

  return [
    { url: url("/"), lastModified: newest(ofType("homePage")) },
    ...Object.entries(sections).flatMap(([type, path]) => {
      const items = ofType(type);
      if (items.length === 0) return [];
      const details = DETAIL_TYPES.has(type) ? items : [];
      return [
        { url: url(path), lastModified: newest(items) },
        ...details.flatMap(({ slug, updatedAt }) =>
          slug ? [{ url: url(`${path}/${encodeURIComponent(slug)}`), lastModified: updatedAt }] : [],
        ),
      ];
    }),
  ];
}

/** Metadata for a list page. A page with no entries yet is kept out of search results. */
export function createSectionMetadata(sanityFetch: SanityFetch) {
  return async (type: string, metadata: Metadata): Promise<Metadata> => {
    const count = await sanityFetch<number>({
      query: `count(*[_type == $type && draft != true])`,
      params: { type },
    });
    return count > 0 ? metadata : { ...metadata, robots: { index: false, follow: true } };
  };
}

interface PersonInput {
  name: string;
  jobTitle?: string;
  url: string;
  /** A bare iD, as returned by `normaliseOrcid`. */
  orcid?: string | null;
  affiliations?: (string | null | undefined)[];
  contactInfo?: Partial<ContactInfo> | null;
}

/** schema.org Person, so search engines can tie the site to the researcher's other profiles. */
export function personJsonLd({ name, jobTitle, url, orcid, affiliations = [], contactInfo }: PersonInput) {
  const sameAs = [
    orcid && `https://orcid.org/${orcid}`,
    safeUrl(contactInfo?.googleScholar),
    safeUrl(contactInfo?.linkedin),
    safeUrl(contactInfo?.github),
    safeUrl(contactInfo?.X),
  ].filter(Boolean);
  const affiliation = affiliations
    .filter(Boolean)
    .map((name) => ({ "@type": "Organization", name }));

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    ...(jobTitle && { jobTitle }),
    url,
    ...(affiliation.length > 0 && { affiliation }),
    ...(sameAs.length > 0 && { sameAs }),
  };
}
