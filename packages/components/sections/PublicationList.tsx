import { cn } from "@research-homepage/ui";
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
 * Publications as a list of panels, each on its own surface: year and status,
 * then title, authors, venue, abstract and links. CMS URLs pass through safeUrl
 * before any href.
 */
export default function PublicationList({
  publications,
  citationsByDoi = {},
}: PublicationListProps) {
  const urlForImage = getUrlForImage();

  return (
    <ol className="space-y-4">
      {publications.map((publication) => {
        const doi = normaliseDoi(publication.doi);
        const links = [
          { label: doi && `doi:${doi}`, href: doi && `https://doi.org/${doi}`, mono: true },
          { label: "PDF", href: safeUrl(publication.pdfLink) },
          { label: "Preprint", href: safeUrl(publication.preprintLink) },
          { label: "Google Scholar", href: safeUrl(publication.googleScholarLink) },
        ].filter((l): l is { label: string; href: string; mono?: boolean } => Boolean(l.href));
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
            className={cn(
              "grid gap-x-8 gap-y-5 rounded-xl border bg-muted/50 p-5 md:p-7",
              image && "md:grid-cols-[minmax(0,1fr)_12rem]",
            )}
          >
            <div className="min-w-0 space-y-3">
              {(publication.year || status || publication.featured) && (
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-sm text-muted-foreground">
                  {publication.year && (
                    <span className="font-medium text-foreground tabular-nums">
                      {publication.year}
                    </span>
                  )}
                  {status && <span>{status}</span>}
                  {publication.featured && (
                    <span className="inline-flex items-center gap-1.5">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
                      Featured
                    </span>
                  )}
                </p>
              )}

              <h2 className="max-w-[60ch] text-xl leading-snug font-semibold">
                {titleHref ? (
                  <a
                    href={titleHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="decoration-primary decoration-2 underline-offset-4 hover:underline"
                  >
                    {publication.title}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  publication.title
                )}
              </h2>

              {publication.authors && <p className="max-w-[70ch]">{publication.authors}</p>}

              {(journal || published || citations > 0) && (
                <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  {(journal || published) && (
                    <span>
                      {journal && <cite className="text-foreground">{journal}</cite>}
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
                  className="max-w-[70ch] text-[0.9375rem]"
                />
              )}

              <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-sm">
                {links.map((link) => (
                  <li key={link.label} className="min-w-0">
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "text-link inline-block py-1 break-all",
                        link.mono && "font-mono text-[0.8125rem]",
                      )}
                    >
                      {link.label}
                      <span className="sr-only"> (opens in a new tab)</span>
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
