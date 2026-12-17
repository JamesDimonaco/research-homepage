import { sanityFetch } from "@/sanity/lib/client";
import { PublicationList } from "@research-homepage/components";
import type { Publication } from "@research-homepage/cms";

export default async function PublicationsPage() {
  const publications = await sanityFetch<Publication[]>({
    // Newest first. A paper with only a year sorts to the end of that year.
    query: `*[_type == "publication"] | order(coalesce(featured, false) desc, coalesce(publicationDate, string(year) + "-12-31", "") desc, _createdAt desc)`,
  });

  return (
    <div className="container mx-auto px-4 md:px-6 lg:px-8 py-16">
      <h1 className="text-4xl md:text-5xl font-bold mb-8">Publications</h1>

      {publications?.length ? (
        <PublicationList publications={publications} />
      ) : (
        <p className="text-muted-foreground text-center py-12">
          No publications yet. Add some in Sanity Studio.
        </p>
      )}
    </div>
  );
}
