import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { ConferenceCard, PageHeader } from "@research-homepage/components";
import type { Conference } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("conference", {
    title: "Talks & Conferences",
    description:
      "Conference talks and presentations by Researcher Name.",
  });

export default async function ConferencesPage() {
  const items = await sanityFetch<Conference[]>({
    query: `*[_type == "conference"] | order(featured desc, date desc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Talks & Conferences" />

      {items?.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <ConferenceCard conference={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No talks yet. Add some in Sanity Studio.</p>
      )}
    </div>
  );
}
