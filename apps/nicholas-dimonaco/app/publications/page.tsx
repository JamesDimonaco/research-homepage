import type { Metadata } from "next";
import { sanityFetch } from "@/sanity/lib/client";
import Link from "next/link";
import type { Publication, ContactInfo, ScholarMetrics } from "@research-homepage/cms";
import { serializeJsonLd, safeUrl, fetchScholarMetrics, normaliseOrcid } from "@research-homepage/cms";
import { PublicationList, ScholarStats } from "@research-homepage/components";

export const metadata: Metadata = {
  title: "Publications",
  description:
    "Peer-reviewed publications, preprints, and in-press articles by Dr. Nicholas Dimonaco in computational biology, genomics, and bioinformatics.",
  openGraph: {
    title: "Publications | Dr. Nicholas Dimonaco",
    description:
      "Peer-reviewed publications and preprints in computational biology, genomics, and bioinformatics.",
  },
};

// Newest first. A paper with only a year sorts to the end of that year.
// `featured` stays out of the order: it is unset on older papers, and it only drives the "Featured" label.
const publicationsQuery = `*[_type == "publication"] | order(coalesce(featured, false) desc, coalesce(publicationDate, string(year) + "-12-31", "") desc, _createdAt desc)`;
const contactQuery = `*[_type == "contactInfo"][0]`;
const orcidQuery = `*[_type == "homePage"][0]{ orcid, citationsOverride, hIndexOverride, i10IndexOverride, metricsSourceLabel }`;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nicholas.dimonaco.co.uk";

const EMPTY_METRICS: ScholarMetrics = { author: null, citationsByDoi: {} };

export default async function Publications() {
  const [rawPublications, contactInfo, homePageMeta] = await Promise.all([
    sanityFetch<Publication[]>({ query: publicationsQuery }),
    sanityFetch<ContactInfo>({ query: contactQuery }),
    sanityFetch<{
      orcid?: string;
      citationsOverride?: number;
      hIndexOverride?: number;
      i10IndexOverride?: number;
      metricsSourceLabel?: string;
    }>({ query: orcidQuery }),
  ]);

  // Citation metrics (author strip + per-paper counts), cached for a day and
  // never allowed to break the page if OpenAlex is unavailable.
  let metrics: ScholarMetrics = EMPTY_METRICS;
  const orcid = homePageMeta?.orcid ? normaliseOrcid(homePageMeta.orcid) : null;
  if (orcid) {
    metrics = await fetchScholarMetrics(orcid, {
      revalidate: 86400,
    }).catch(() => EMPTY_METRICS);
  }

  // Scheme-sanitise all CMS/imported URLs up front so no `javascript:` (etc.)
  // value can reach an href or the JSON-LD graph. safeUrl() returns undefined
  // for unsafe schemes, which the existing truthy guards already skip.
  const publications = rawPublications.map((p) => ({
    ...p,
    pdfLink: safeUrl(p.pdfLink),
    preprintLink: safeUrl(p.preprintLink),
    googleScholarLink: safeUrl(p.googleScholarLink),
  }));
  const contactGoogleScholar = safeUrl(contactInfo?.googleScholar);

  // Build ScholarlyArticle JSON-LD for published works
  const scholarlyArticlesJsonLd = {
    "@context": "https://schema.org",
    "@graph": publications
      .filter((p) => p.status === "published" || p.status === "preprint")
      .map((p) => ({
        "@type": "ScholarlyArticle",
        headline: p.title,
        ...(p.authors && { author: p.authors }),
        ...(p.journal && { publisher: { "@type": "Organization", name: p.journal } }),
        ...(p.year && { datePublished: String(p.year) }),
        ...(p.publicationDate && { datePublished: p.publicationDate }),
        ...(p.description && { abstract: p.description }),
        ...(p.doi && { identifier: `https://doi.org/${p.doi}` }),
        ...(p.googleScholarLink && { url: p.googleScholarLink }),
        ...(p.pdfLink && { url: p.pdfLink }),
        isPartOf: { "@type": "WebPage", url: `${siteUrl}/publications` },
      })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(scholarlyArticlesJsonLd) }}
      />
      <main className="bg-background py-16 min-h-screen">
      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4">
          Publications
        </h1>
        <p className="text-lg text-muted-foreground mb-8">
          This is a selection of publications. For a complete list, please see my {contactGoogleScholar ? (
            <Link href={contactGoogleScholar} target="_blank" rel="noopener noreferrer" className="underline hover:text-primary">
              Google Scholar
            </Link>
          ) : (
            "Google Scholar"
          )} profile.
        </p>
        <ScholarStats
          author={metrics.author}
          overrides={{
            citations: homePageMeta?.citationsOverride,
            hIndex: homePageMeta?.hIndexOverride,
            i10Index: homePageMeta?.i10IndexOverride,
          }}
          sourceLabel={homePageMeta?.metricsSourceLabel}
          className="mb-10"
          showWorks={false}
        />
        <PublicationList
          publications={publications}
          citationsByDoi={metrics.citationsByDoi}
        />
      </div>
    </main>
    </>
  );
}
