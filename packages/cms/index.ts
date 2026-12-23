// Server-safe exports for site pages. Studio tools and schemas live in
// "@research-homepage/cms/studio".

// Library utilities
export { createSanityClient, type SanityClientConfig, type QueryParams } from "./lib/client";
export { createImageBuilder, type ImageBuilderConfig } from "./lib/image";
export { serializeJsonLd, safeUrl, stripUnsafeChars } from "./lib/security";
export {
  SITE_SECTIONS,
  buildSitemap,
  createSectionMetadata,
  fetchSitemapEntries,
  personJsonLd,
} from "./lib/seo";

// Scholar data from OpenAlex and ORCID
export {
  fetchWorksByOrcid,
  fetchAuthorByOrcid,
  fetchScholarMetrics,
  normaliseOrcid,
  normaliseDoi,
  type MappedWork,
  type AuthorProfile,
  type ScholarMetrics,
} from "./plugins/orcid-import/openalex";
export { fetchPublicationCountByOrcid, fetchWorksFromOrcid } from "./plugins/orcid-import/orcid";
export { isBiocondaName, isPypiName } from "./plugins/github-import/packages";

// Types
export * from "./types";
