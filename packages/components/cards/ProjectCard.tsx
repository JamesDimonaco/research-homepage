import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, Button, cn } from "@research-homepage/ui";
import { safeUrl, type Project } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { formatMonth, humanise } from "../format";

interface ProjectCardProps {
  project: Project;
  /** Use "h3" when the cards sit under a section heading. */
  heading?: "h2" | "h3";
}

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

export default function ProjectCard({ project, heading: Heading = "h2" }: ProjectCardProps) {
  const imageUrl = project.image ? getUrlForImage()(project.image) : null;
  const links = (project.links ?? [])
    .map((link) => ({ ...link, url: safeUrl(link.url) }))
    .filter((link): link is typeof link & { url: string } => Boolean(link.url));
  const facts = [
    project.funding?.source &&
      `Funded by ${[project.funding.source, project.funding.amount].filter(Boolean).join(", ")}`,
    project.collaborators?.length && plural(project.collaborators.length, "collaborator"),
    project.publications?.length && plural(project.publications.length, "publication"),
  ].filter(Boolean);

  return (
    <Card className={cn("h-full", imageUrl && "pt-0")}>
      {imageUrl && (
        <div className="relative h-48 bg-muted">
          <Image src={imageUrl} alt="" fill className="object-cover" />
        </div>
      )}
      <CardContent className="flex flex-1 flex-col gap-3">
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
          <span>{humanise(project.status)}</span>
          {project.startDate && (
            <span>
              {formatMonth(project.startDate)}
              {project.endDate && ` to ${formatMonth(project.endDate)}`}
            </span>
          )}
          {project.featured && <span>Featured</span>}
        </p>
        <Heading className="text-lg leading-snug font-semibold">
          {project.slug ? (
            <Link
              href={`/projects/${project.slug.current}`}
              className="py-0.5 decoration-primary decoration-2 underline-offset-4 hover:underline"
            >
              {project.title}
            </Link>
          ) : (
            project.title
          )}
        </Heading>
        <p className="line-clamp-3 leading-relaxed">{project.summary}</p>
        {facts.length > 0 && (
          <ul className="space-y-1 text-muted-foreground">
            {facts.map((fact) => (
              <li key={String(fact)}>{fact}</li>
            ))}
          </ul>
        )}
        {project.keywords && project.keywords.length > 0 && (
          <p className="text-muted-foreground">{project.keywords.join(", ")}</p>
        )}
        {links.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            {links.map((link, index) => (
              <Button key={link._key || index} asChild size="sm" variant="outline">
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
