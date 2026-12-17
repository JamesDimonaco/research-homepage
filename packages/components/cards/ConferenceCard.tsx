import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, Button, cn } from "@research-homepage/ui";
import { safeUrl, type Conference } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { formatDate, humanise } from "../format";

interface ConferenceCardProps {
  conference: Conference;
  /** Use "h3" when the cards sit under a section heading. */
  heading?: "h2" | "h3";
}

export default function ConferenceCard({ conference, heading: Heading = "h2" }: ConferenceCardProps) {
  const imageUrl = conference.image ? getUrlForImage()(conference.image) : null;
  const links = [
    { title: "Watch", url: conference.video?.embedUrl },
    { title: "Slides", url: conference.slides?.embedUrl },
    { title: "Slides (PDF)", url: conference.slides?.downloadUrl },
    ...(conference.links ?? []),
  ]
    .map((l) => ({ title: l.title, url: safeUrl(l.url) }))
    .filter((l): l is { title: string; url: string } => Boolean(l.url));

  return (
    <Card className={cn("h-full", imageUrl && "pt-0")}>
      {imageUrl && (
        <div className="relative h-48 bg-muted">
          <Image src={imageUrl} alt="" fill className="object-cover" />
        </div>
      )}
      <CardContent className="flex flex-1 flex-col gap-3">
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
          <time dateTime={conference.date}>{formatDate(conference.date)}</time>
          {conference.location && <span>{conference.location}</span>}
          {conference.featured && <span>Featured</span>}
        </p>
        <Heading className="text-lg leading-snug font-semibold">
          {conference.slug ? (
            <Link
              href={`/conferences/${conference.slug.current}`}
              className="py-0.5 decoration-primary decoration-2 underline-offset-4 hover:underline"
            >
              {conference.title}
            </Link>
          ) : (
            conference.title
          )}
        </Heading>
        <p>
          {humanise(conference.type)}, <cite>{conference.conference}</cite>
        </p>
        {conference.abstract && (
          <p className="line-clamp-3 leading-relaxed text-muted-foreground">
            {conference.abstract}
          </p>
        )}
        {conference.coAuthors && conference.coAuthors.length > 0 && (
          <p className="text-muted-foreground">
            With {conference.coAuthors.join(", ")}
          </p>
        )}
        {conference.keywords && conference.keywords.length > 0 && (
          <p className="text-muted-foreground">{conference.keywords.join(", ")}</p>
        )}
        {links.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            {links.map((link) => (
              <Button key={link.url} asChild size="sm" variant="outline">
                <Link href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.title}
                </Link>
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
