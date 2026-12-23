import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import type { Dataset } from "@research-homepage/cms";
import { DatasetCard, PageHeader } from "@research-homepage/components";

export const generateMetadata = () =>
  sectionMetadata("dataset", {
    title: "Datasets",
    description:
      "Open research datasets from Dr. Nicholas Dimonaco in genomics and bioinformatics.",
  });

const datasetsQuery = `*[_type == "dataset"] | order(coalesce(order, 0), featured desc, releaseDate desc) {
  ...,
  "relatedProject": relatedProject->{title, slug},
  "relatedPublication": relatedPublication->{title, googleScholarLink}
}`;

export default async function DatasetsPage() {
  const datasets = await sanityFetch<Dataset[]>({ query: datasetsQuery });

  const groups = [
    { title: "Featured datasets", featured: true, datasets: datasets.filter((d) => d.featured) },
    {
      title: "Open access",
      featured: false,
      datasets: datasets.filter((d) => d.accessType === "open"),
    },
    {
      title: "Other datasets",
      featured: false,
      datasets: datasets.filter((d) => !d.featured && d.accessType !== "open"),
    },
  ].filter((group) => group.datasets.length > 0);

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Research Data & Datasets">
        Open datasets, code repositories, and research data for reproducible science.
      </PageHeader>

      {datasets.length === 0 && <p className="text-muted-foreground">No datasets yet.</p>}

      <div className="space-y-14">
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-6 text-2xl font-semibold">
              {group.title}{" "}
              <span className="font-mono text-base font-normal text-muted-foreground tabular-nums">
                {group.datasets.length}
              </span>
            </h2>
            <ul
              className={
                group.featured
                  ? "grid gap-6 lg:grid-cols-2"
                  : "grid gap-6 md:grid-cols-2 lg:grid-cols-3"
              }
            >
              {group.datasets.map((dataset) => (
                <li key={dataset._id}>
                  <DatasetCard dataset={dataset} featured={group.featured} heading="h3" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
