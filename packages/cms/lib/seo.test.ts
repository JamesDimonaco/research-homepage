import { describe, expect, it } from "vitest";
import {
  buildSitemap,
  createSectionMetadata,
  fetchSitemapEntries,
  personJsonLd,
  SITE_SECTIONS,
} from "./seo";

const SITE = "https://example.org";
const entry = (type: string, slug: string | null, updatedAt: string) => ({ type, slug, updatedAt });

describe("buildSitemap", () => {
  const sitemap = buildSitemap(SITE, [
    entry("homePage", null, "2026-01-01T00:00:00Z"),
    entry("conference", "old-talk", "2026-02-01T00:00:00Z"),
    entry("conference", "new-talk", "2026-03-01T00:00:00Z"),
    entry("tool", null, "2026-04-01T00:00:00Z"),
  ]);

  it("lists the homepage, pages with content and each detail page, and no empty page", () => {
    expect(sitemap.map((item) => item.url)).toEqual([
      "https://example.org/",
      "https://example.org/conferences",
      "https://example.org/conferences/old-talk",
      "https://example.org/conferences/new-talk",
      "https://example.org/tools",
    ]);
  });

  it("dates a list page by its newest entry", () => {
    expect(sitemap[1]?.lastModified).toBe("2026-03-01T00:00:00Z");
    expect(sitemap[2]?.lastModified).toBe("2026-02-01T00:00:00Z");
  });

  it("keeps the homepage when the CMS is empty", () => {
    expect(buildSitemap(SITE, []).map((item) => item.url)).toEqual(["https://example.org/"]);
  });

  it("does not link to detail pages that do not exist", () => {
    // Publications and tools have no page of their own, even if a slug is set.
    const urls = buildSitemap(SITE, [entry("tool", "a-tool", "2026-01-01T00:00:00Z")]).map((i) => i.url);
    expect(urls).not.toContain("https://example.org/tools/a-tool");
  });

  it("skips a detail page with no slug", () => {
    const urls = buildSitemap(SITE, [entry("news", null, "2026-01-01T00:00:00Z")]).map((i) => i.url);
    expect(urls).toEqual(["https://example.org/", "https://example.org/news"]);
  });

  it("escapes slugs, because Next writes them into the XML as they are", () => {
    const urls = buildSitemap(SITE, [entry("blog", "a&b", "2026-01-01T00:00:00Z")]).map((i) => i.url);
    expect(urls).toContain("https://example.org/blog/a%26b");
  });

  it("lists /team only for a site that has that page", () => {
    const team = [entry("teamMember", null, "2026-01-01T00:00:00Z")];
    expect(buildSitemap(SITE, team)).toHaveLength(1);
    expect(
      buildSitemap(SITE, team, { ...SITE_SECTIONS, teamMember: "/team" }).map((i) => i.url),
    ).toContain("https://example.org/team");
  });
});

describe("createSectionMetadata", () => {
  const withCount = (count: number) =>
    createSectionMetadata((async () => count) as Parameters<typeof createSectionMetadata>[0]);

  it("keeps an empty page out of search results", async () => {
    expect(await withCount(0)("news", { title: "News" })).toEqual({
      title: "News",
      robots: { index: false, follow: true },
    });
  });

  it("lets a page with one entry be indexed", async () => {
    expect(await withCount(1)("news", { title: "News" })).toEqual({ title: "News" });
  });
});

describe("CMS queries", () => {
  // Draft posts return a 404, so they must not be listed or make a page look full.
  it("leave out posts marked as draft", async () => {
    const queries: string[] = [];
    const sanityFetch = (async ({ query }: { query: string }) => {
      queries.push(query);
      return [];
    }) as unknown as Parameters<typeof createSectionMetadata>[0];

    await fetchSitemapEntries(sanityFetch);
    await createSectionMetadata(sanityFetch)("blog", {});

    expect(queries).toHaveLength(2);
    for (const query of queries) expect(query).toContain("draft != true");
  });
});

describe("personJsonLd", () => {
  it("links the person to their ORCID record and institutions", () => {
    const person = personJsonLd({
      name: "Dr. Ada",
      url: SITE,
      orcid: "0000-0002-1825-0097",
      affiliations: ["Uni A", "Uni B"],
      contactInfo: { github: "https://github.com/ada" },
    });
    expect(person.sameAs).toEqual(["https://orcid.org/0000-0002-1825-0097", "https://github.com/ada"]);
    expect(person.affiliation).toEqual([
      { "@type": "Organization", name: "Uni A" },
      { "@type": "Organization", name: "Uni B" },
    ]);
  });

  it("drops unsafe links and leaves out what is not set", () => {
    // Unset Sanity fields come back as null.
    const person = personJsonLd({
      name: "Dr. Ada",
      url: SITE,
      orcid: null,
      affiliations: [null],
      contactInfo: { github: "javascript:alert(1)" },
    });
    expect(person).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Dr. Ada",
      url: SITE,
    });
  });
});
