import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { ProjectCard, PageHeader } from "@research-homepage/components";
import type { Project } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("project", {
    title: "Projects",
    description:
      "Research projects by Researcher Name.",
  });

export default async function ProjectsPage() {
  const items = await sanityFetch<Project[]>({
    query: `*[_type == "project"] | order(featured desc, order asc, startDate desc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Research Projects" />

      {items?.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <ProjectCard project={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No projects yet. Add some in Sanity Studio.</p>
      )}
    </div>
  );
}
