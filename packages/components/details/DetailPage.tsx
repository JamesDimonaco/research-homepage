import Link from "next/link";
import { RiArrowLeftLine, RiArrowRightUpLine } from "@remixicon/react";
import { Badge, Button } from "@research-homepage/ui";
import { safeUrl, type SanityImage } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import ClickableImage from "../media/ClickableImage";

interface DetailPageProps {
  /** Where the back link goes, and what it calls the list. */
  back: { href: string; label: string };
  /** Short facts above the title: type, date, place. */
  meta: React.ReactNode[];
  title: string;
  lead?: React.ReactNode;
  image?: SanityImage & { alt?: string };
  children: React.ReactNode;
}

/** The frame every detail page shares: back link, facts, title, lead, image, then sections. */
export function DetailPage({ back, meta, title, lead, image, children }: DetailPageProps) {
  const imageUrl = image ? getUrlForImage()(image) : null;
  const facts = meta.filter(Boolean);

  return (
    <article className="container mx-auto px-4 py-10 md:px-6 md:py-14 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <Link
          href={back.href}
          className="inline-flex items-center gap-1.5 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <RiArrowLeftLine aria-hidden="true" className="size-4" />
          {back.label}
        </Link>

        <header className="mt-6 space-y-4">
          {facts.length > 0 && (
            <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-sm text-muted-foreground">
              {facts.map((fact, index) => (
                <li key={index}>{fact}</li>
              ))}
            </ul>
          )}
          <h1 className="text-3xl leading-tight font-semibold md:text-4xl">{title}</h1>
          {lead && <p className="text-lg leading-relaxed whitespace-pre-line">{lead}</p>}
        </header>

        {imageUrl && (
          <ClickableImage
            src={imageUrl}
            alt={image?.alt || title}
            className="mt-8 aspect-video w-full overflow-hidden rounded-xl border bg-muted"
          />
        )}

        <div className="mt-10 space-y-10">{children}</div>
      </div>
    </article>
  );
}

/** A titled block on a detail page. */
export function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t pt-6">
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** Label and value rows, for funding, sizes and licences. */
export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  const shown = rows.filter(([, value]) => Boolean(value));
  if (shown.length === 0) return null;

  return (
    <dl className="grid gap-x-10 gap-y-1 sm:grid-cols-[max-content_1fr] sm:gap-y-3">
      {shown.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-sm text-muted-foreground sm:pt-0.5">{label}</dt>
          <dd className="mb-3 min-w-0 wrap-anywhere sm:mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A link that leaves the site. It opens a new tab and says so. */
export function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-link">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

interface LinkItem {
  title: string;
  url?: string;
  primary?: boolean;
}

/** Outbound links as a row of buttons. Unsafe URLs are dropped. */
export function LinkButtons({ links }: { links: LinkItem[] }) {
  const safe = links
    .map((link) => ({ ...link, url: safeUrl(link.url) }))
    .filter((link): link is LinkItem & { url: string } => Boolean(link.url));
  if (safe.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {safe.map((link) => (
        <li key={`${link.title}-${link.url}`}>
          <Button asChild variant={link.primary ? "default" : "outline"} size="lg">
            <a href={link.url} target="_blank" rel="noopener noreferrer">
              {link.title}
              <RiArrowRightUpLine aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** Keywords and tags as quiet labels. */
export function TagList({ tags }: { tags?: string[] }) {
  if (!tags?.length) return null;

  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="secondary">{tag}</Badge>
        </li>
      ))}
    </ul>
  );
}
