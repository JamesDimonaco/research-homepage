import { CV } from "@research-homepage/cms";
import { Button } from "@research-homepage/ui";
import { formatMonth } from "../format";

interface CVSectionProps {
  cvs: CV[];
  /** Sanity project ID for constructing file URLs */
  projectId: string;
  /** Sanity dataset name for constructing file URLs */
  dataset: string;
}

export default function CVSection({ cvs, projectId, dataset }: CVSectionProps) {
  if (!cvs || cvs.length === 0) return null;

  const primary = cvs.find((cv) => cv.isPrimary) ?? cvs[0];
  const ordered = [...cvs].sort(
    (a, b) => Number(b === primary) - Number(a === primary),
  );

  const fileUrl = (file: CV["file"]) =>
    `https://cdn.sanity.io/files/${projectId}/${dataset}/${file.asset._ref.replace("file-", "").replace("-", ".")}`;

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-semibold md:text-3xl">CV</h2>
        <ul className="max-w-3xl divide-y border-y">
          {ordered.map((cv) => (
            <li
              key={cv._id}
              className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-5"
            >
              <div className="min-w-0 space-y-1">
                <h3 className="text-lg font-medium">
                  {cv.title}{" "}
                  <span className="font-mono text-sm font-normal text-muted-foreground">
                    {cv.version}
                  </span>
                </h3>
                {cv.description && (
                  <p className="max-w-[65ch] text-sm">{cv.description}</p>
                )}
                <p className="text-sm text-muted-foreground">
                  {[
                    `Updated ${formatMonth(cv.lastUpdated)}`,
                    cv.pages && `${cv.pages} pages`,
                    cv.fileSize,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
              <Button asChild variant={cv === primary ? "default" : "outline"}>
                <a
                  href={fileUrl(cv.file)}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Download<span className="sr-only"> {cv.title}</span>
                </a>
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
