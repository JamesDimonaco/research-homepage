import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { NewsCard, PageHeader } from "@research-homepage/components";
import type { News } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("news", {
    title: "News",
    description:
      "Research updates and announcements from Researcher Name.",
  });

export default async function NewsPage() {
  const items = await sanityFetch<News[]>({
    query: `*[_type == "news" && draft != true] | order(featured desc, date desc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="News & Updates" />

      {items?.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <NewsCard news={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No news yet. Add some in Sanity Studio.</p>
      )}
    </div>
  );
}
