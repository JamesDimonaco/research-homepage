import type { Conference } from "@research-homepage/cms";
import { safeUrl } from "@research-homepage/cms";
import { formatDate } from "../format";
import RichText from "../media/RichText";
import { DetailPage, DetailSection, ExternalLink, LinkButtons, TagList } from "./DetailPage";

const TYPE_LABELS: Record<Conference["type"], string> = {
  keynote: "Keynote",
  invited: "Invited talk",
  conference: "Conference talk",
  workshop: "Workshop",
  poster: "Poster",
  panel: "Panel",
  seminar: "Seminar",
};

const VIDEO_PLATFORMS = { youtube: "YouTube", vimeo: "Vimeo", other: "the video site" };

/**
 * Turns a watch link into the player link an iframe can load. Only https is
 * embedded. A YouTube or Vimeo link with no video id gives null, because those
 * sites refuse to load any other page in a frame.
 */
const embedUrl = (raw?: string) => {
  const safe = safeUrl(raw);
  if (!safe?.startsWith("https://") || !URL.canParse(safe)) return null;

  const url = new URL(safe);
  const host = url.hostname.replace(/^(www|m)\./, "");
  const path = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" || host === "youtube.com") {
    const id =
      host === "youtu.be"
        ? path[0]
        : path[0] === "watch"
          ? url.searchParams.get("v")
          : ["embed", "live", "shorts"].includes(path[0] ?? "")
            ? path[1]
            : null;
    return id && /^[\w-]+$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = path.filter((part) => /^\d+$/.test(part)).pop();
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  return safe;
};

function Embed({ src, title }: { src: string; title: string }) {
  return (
    <iframe
      src={src}
      title={title}
      loading="lazy"
      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="aspect-video w-full rounded-lg border bg-muted"
    />
  );
}

export default function ConferenceDetail({ conference }: { conference: Conference }) {
  const video = embedUrl(conference.video?.embedUrl);
  const slides = embedUrl(conference.slides?.embedUrl);
  const paper = conference.relatedPublication;
  const paperUrl = safeUrl(paper?.googleScholarLink);
  const paperYear = paper?.publicationDate
    ? new Date(paper.publicationDate).getUTCFullYear()
    : paper?.year;
  const links = [
    {
      title: `Watch on ${VIDEO_PLATFORMS[conference.video?.platform || "other"]}`,
      url: conference.video?.embedUrl,
    },
    { title: "Download slides", url: conference.slides?.downloadUrl },
    ...(conference.links ?? []),
  ];

  return (
    <DetailPage
      back={{ href: "/conferences", label: "All talks" }}
      meta={[
        TYPE_LABELS[conference.type],
        <time key="date" dateTime={conference.date}>
          {formatDate(conference.date)}
        </time>,
        conference.location,
        conference.featured && "Featured",
      ]}
      title={conference.title}
      lead={<cite>{conference.conference}</cite>}
      image={conference.image}
    >
      {conference.abstract && (
        <DetailSection title="Abstract">
          <p className="max-w-[70ch] leading-7">{conference.abstract}</p>
        </DetailSection>
      )}

      {conference.description && (
        <DetailSection title="Description">
          <RichText value={conference.description} />
        </DetailSection>
      )}

      {video && (
        <DetailSection title="Recording">
          <Embed src={video} title={`Recording of ${conference.title}`} />
        </DetailSection>
      )}

      {slides && (
        <DetailSection title="Slides">
          <Embed src={slides} title={`Slides for ${conference.title}`} />
        </DetailSection>
      )}

      {conference.coAuthors && conference.coAuthors.length > 0 && (
        <DetailSection title="Co-presenters">
          <p>{conference.coAuthors.join(", ")}</p>
        </DetailSection>
      )}

      {paper && (
        <DetailSection title="Related publication">
          <p>
            {paperUrl ? <ExternalLink href={paperUrl}>{paper.title}</ExternalLink> : paper.title}
            {paperYear && (
              <span className="font-mono text-sm text-muted-foreground"> {paperYear}</span>
            )}
          </p>
        </DetailSection>
      )}

      {links.some((link) => safeUrl(link.url)) && (
        <DetailSection title="Links">
          <LinkButtons links={links} />
        </DetailSection>
      )}

      {conference.keywords && conference.keywords.length > 0 && (
        <DetailSection title="Keywords">
          <TagList tags={conference.keywords} />
        </DetailSection>
      )}
    </DetailPage>
  );
}
