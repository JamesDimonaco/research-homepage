import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { DatasetCard, PageHeader } from "@research-homepage/components";
import type { Dataset } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("dataset", {
    title: "Datasets",
    description:
      "Research datasets from Researcher Name.",
  });

export default async function DatasetsPage() {
  const items = await sanityFetch<Dataset[]>({
    query: `*[_type == "dataset"] | order(featured desc, releaseDate desc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Datasets" />

      {items?.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <DatasetCard dataset={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No datasets yet. Add some in Sanity Studio.</p>
      )}
    </div>
  );
}
