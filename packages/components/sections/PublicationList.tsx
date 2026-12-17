import type { Publication } from "@research-homepage/cms";
import { normaliseDoi, safeUrl } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { formatDate, formatNumber, humanise } from "../format";
import CiteButton from "../media/CiteButton";
import ExpandableText from "../media/ExpandableText";
import { PublicationImage } from "../media/PublicationImage";

interface PublicationListProps {
  publications: Publication[];
  /** Citation counts keyed by normalised DOI, as returned by fetchScholarMetrics. */
  citationsByDoi?: Record<string, number>;
}

const statusLabel = (publication: Publication) => {
  if (!publication.status || publication.status === "published") return null;
  if (publication.status === "other") return publication.customStatus || null;
  return humanise(publication.status);
};

/**
 * Publications as a reference list: year in the margin, then title, authors,
 * venue, abstract and links. CMS URLs pass through safeUrl before any href.
 */
export default function PublicationList({
  publications,
  citationsByDoi = {},
}: PublicationListProps) {
  const urlForImage = getUrlForImage();

  return (
    <ol className="divide-y border-y">
      {publications.map((publication) => {
        const doi = normaliseDoi(publication.doi);
        const links = [
          { label: doi && `doi:${doi}`, href: doi && `https://doi.org/${doi}` },
          { label: "PDF", href: safeUrl(publication.pdfLink) },
          { label: "Preprint", href: safeUrl(publication.preprintLink) },
          { label: "Google Scholar", href: safeUrl(publication.googleScholarLink) },
        ].filter((l): l is { label: string; href: string } => Boolean(l.href));
        const titleHref = links[0]?.href;
        const image = publication.image ? urlForImage(publication.image) : null;
        const status = statusLabel(publication);
        const citations = (doi && citationsByDoi[doi]) || 0;
        const published = publication.publicationDate
          ? formatDate(publication.publicationDate)
          : null;
        const { journal } = publication;

        return (
          <li
            key={publication._id}
            className="grid gap-x-8 gap-y-4 py-8 md:grid-cols-[4rem_minmax(0,1fr)_12rem] md:py-10"
          >
            <p className="flex gap-3 font-mono text-sm text-muted-foreground md:flex-col md:gap-1 md:pt-1">
              {publication.year && (
                <span className="tabular-nums">{publication.year}</span>
              )}
              {publication.featured && <span>Featured</span>}
            </p>

            <div className="max-w-[70ch] space-y-3">
              <h2 className="text-xl leading-snug font-semibold">
                {titleHref ? (
                  <a
                    href={titleHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="decoration-primary decoration-2 underline-offset-4 hover:underline"
                  >
                    {publication.title}
                  </a>
                ) : (
                  publication.title
                )}
              </h2>

              {publication.authors && <p>{publication.authors}</p>}

              {(status || journal || published || citations > 0) && (
                <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  {status && <span className="text-foreground">{status}</span>}
                  {(journal || published) && (
                    <span>
                      {journal && <cite>{journal}</cite>}
                      {journal && published && ", "}
                      {published}
                    </span>
                  )}
                  {citations > 0 && (
                    <span>
                      {formatNumber(citations)}{" "}
                      {citations === 1 ? "citation" : "citations"}
                    </span>
                  )}
                </p>
              )}

              {publication.description && (
                <ExpandableText
                  text={publication.description}
                  noun="abstract"
                  className="text-sm"
                />
              )}

              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm">
                {links.map((link) => (
                  <li key={link.label} className="min-w-0">
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link break-all"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <CiteButton
                    publication={{
                      title: publication.title,
                      authors: publication.authors,
                      year: publication.year,
                      journal: publication.journal,
                      doi: publication.doi,
                      status: publication.status,
                    }}
                  />
                </li>
              </ul>
            </div>

            {image && (
              <div className="max-w-xs md:max-w-none">
                <PublicationImage
                  src={image}
                  alt={`Figure from ${publication.title}`}
                  title={publication.title}
                />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
