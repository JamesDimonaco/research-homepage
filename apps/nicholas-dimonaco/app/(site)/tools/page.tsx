import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import type { Tool } from "@research-homepage/cms";
import { PageHeader, ToolCard } from "@research-homepage/components";

export const generateMetadata = () =>
  sectionMetadata("tool", {
    title: "Tools",
    description:
      "Bioinformatics software by Dr. Nicholas Dimonaco, including ORForise, StORF-Reporter, and PyamilySeq.",
  });

export default async function Tools() {
  const tools = await sanityFetch<Tool[]>({ query: `*[_type == "tool"]` });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Tools" />
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <li key={tool._id}>
            <ToolCard tool={tool} />
          </li>
        ))}
      </ul>
    </div>
  );
}
