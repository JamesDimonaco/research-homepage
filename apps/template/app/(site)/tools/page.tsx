import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { ToolCard, PageHeader } from "@research-homepage/components";
import type { Tool } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("tool", {
    title: "Tools & Software",
    description:
      "Research software and tools by Researcher Name.",
  });

export default async function ToolsPage() {
  const items = await sanityFetch<Tool[]>({
    query: `*[_type == "tool"]`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Tools & Software" />

      {items?.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <ToolCard tool={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No tools yet. Add some in Sanity Studio.</p>
      )}
    </div>
  );
}
