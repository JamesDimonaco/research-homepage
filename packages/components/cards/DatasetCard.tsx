import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, Button, cn } from "@research-homepage/ui";
import { Dataset } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { formatMonth, humanise } from "../format";

interface DatasetCardProps {
  dataset: Dataset;
  /** Wide layout with the image beside the text. */
  featured?: boolean;
}

const ACCESS_LABELS: Record<Dataset["accessType"], string> = {
  open: "Open access",
  registration: "Registration required",
  request: "Available on request",
  restricted: "Restricted access",
};

export default function DatasetCard({ dataset, featured = false }: DatasetCardProps) {
  const imageUrl = dataset.image ? getUrlForImage()(dataset.image) : null;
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
        <h3 className={cn("leading-snug font-semibold", featured ? "text-xl" : "text-lg")}>
          {dataset.slug ? (
            <Link
              href={`/datasets/${dataset.slug.current}`}
              className="decoration-primary decoration-2 underline-offset-4 hover:underline"
            >
              {dataset.title}
            </Link>
          ) : (
            dataset.title
          )}
        </h3>
        <p className={cn("leading-relaxed", !featured && "line-clamp-3")}>
          {dataset.description}
        </p>
        {facts.length > 0 && (
          <p className="text-muted-foreground">{facts.join(", ")}</p>
        )}
        {((dataset.downloadUrl && dataset.accessType === "open") ||
          dataset.repositoryUrl) && (
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            {dataset.downloadUrl && dataset.accessType === "open" && (
              <Button asChild size="sm">
                <Link href={dataset.downloadUrl} target="_blank" rel="noopener noreferrer">
                  Download
                </Link>
              </Button>
            )}
            {dataset.repositoryUrl && (
              <Button asChild size="sm" variant="outline">
                <Link href={dataset.repositoryUrl} target="_blank" rel="noopener noreferrer">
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
