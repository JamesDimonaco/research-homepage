import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, Button, cn } from "@research-homepage/ui";
import { safeUrl, type Dataset } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { formatMonth, humanise } from "../format";

interface DatasetCardProps {
  dataset: Dataset;
  /** Wide layout with the image beside the text. */
  featured?: boolean;
  /** Use "h3" when the cards sit under a section heading. */
  heading?: "h2" | "h3";
}

export const ACCESS_LABELS: Record<Dataset["accessType"], string> = {
  open: "Open access",
  registration: "Registration required",
  request: "Available on request",
  restricted: "Restricted access",
};

export default function DatasetCard({ dataset, featured = false, heading: Heading = "h2" }: DatasetCardProps) {
  const imageUrl = dataset.image ? getUrlForImage()(dataset.image) : null;
  const downloadUrl = dataset.accessType === "open" ? safeUrl(dataset.downloadUrl) : undefined;
  const repositoryUrl = safeUrl(dataset.repositoryUrl);
  const facts = [
    dataset.size?.fileSize,
    dataset.size?.samples,
    dataset.version,
    dataset.license,
    featured && dataset.doi && `doi:${dataset.doi}`,
  ].filter(Boolean);

  return (
    <Card
      className={cn(
        "h-full",
        imageUrl && (featured ? "max-md:pt-0 md:flex-row md:py-0" : "pt-0"),
      )}
    >
      {imageUrl && (
        <div
          className={cn(
            "relative h-48 shrink-0 bg-muted",
            featured && "md:h-auto md:w-1/3",
          )}
        >
          <Image src={imageUrl} alt="" fill className="object-cover" />
        </div>
      )}
      <CardContent
        className={cn("flex flex-1 flex-col gap-3", featured && imageUrl && "md:py-4")}
      >
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
          <span>{humanise(dataset.dataType)}</span>
          <span>{ACCESS_LABELS[dataset.accessType]}</span>
          <span>Released {formatMonth(dataset.releaseDate)}</span>
          {dataset.featured && <span>Featured</span>}
        </p>
        <Heading className={cn("leading-snug font-semibold", featured ? "text-xl" : "text-lg")}>
          {dataset.slug ? (
            <Link
              href={`/datasets/${dataset.slug.current}`}
              className="py-0.5 decoration-primary decoration-2 underline-offset-4 hover:underline"
            >
              {dataset.title}
            </Link>
          ) : (
            dataset.title
          )}
        </Heading>
        <p className={cn("leading-relaxed", !featured && "line-clamp-3")}>
          {dataset.description}
        </p>
        {facts.length > 0 && (
          <p className="text-muted-foreground">{facts.join(", ")}</p>
        )}
        {(downloadUrl || repositoryUrl) && (
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            {downloadUrl && (
              <Button asChild size="sm">
                <Link href={downloadUrl} target="_blank" rel="noopener noreferrer">
                  Download
                </Link>
              </Button>
            )}
            {repositoryUrl && (
              <Button asChild size="sm" variant="outline">
                <Link href={repositoryUrl} target="_blank" rel="noopener noreferrer">
                  Repository
                </Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
