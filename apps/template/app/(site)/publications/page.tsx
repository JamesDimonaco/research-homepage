import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { PageHeader, PublicationList } from "@research-homepage/components";
import type { Publication } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("publication", {
    title: "Publications",
    description:
      "Peer-reviewed publications and preprints by Researcher Name.",
  });

export default async function PublicationsPage() {
  const publications = await sanityFetch<Publication[]>({
    // Newest first. A paper with only a year sorts to the end of that year.
    query: `*[_type == "publication"] | order(coalesce(featured, false) desc, coalesce(publicationDate, string(year) + "-12-31", "") desc, _createdAt desc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Publications" />

      {publications?.length ? (
        <PublicationList publications={publications} />
      ) : (
        <p className="text-muted-foreground">
          No publications yet. Add some in Sanity Studio.
        </p>
      )}
    </div>
  );
}
