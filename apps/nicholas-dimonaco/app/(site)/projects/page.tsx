import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import type { Project } from "@research-homepage/cms";
import { PageHeader, ProjectCard } from "@research-homepage/components";

export const generateMetadata = () =>
  sectionMetadata("project", {
    title: "Projects",
    description:
      "Research projects by Dr. Nicholas Dimonaco in computational biology, genomics, and bioinformatics.",
  });

const projectsQuery = `*[_type == "project"] | order(coalesce(order, 0), featured desc, startDate desc) {
  ...,
  "publications": publications[]->
}`;

export default async function ProjectsPage() {
  const projects = await sanityFetch<Project[]>({ query: projectsQuery });

  const groups = [
    { title: "Active projects", projects: projects.filter((p) => p.status === "active") },
    { title: "Completed projects", projects: projects.filter((p) => p.status === "completed") },
    {
      title: "Other projects",
      projects: projects.filter((p) => !["active", "completed"].includes(p.status)),
    },
  ].filter((group) => group.projects.length > 0);

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Research Projects">
        Exploring innovative solutions through interdisciplinary research and collaboration.
      </PageHeader>

      {projects.length === 0 && <p className="text-muted-foreground">No projects yet.</p>}

      <div className="space-y-14">
        {groups.map((group) => (
          <section key={group.title}>
            <h2 className="mb-6 text-2xl font-semibold">
              {group.title}{" "}
              <span className="font-mono text-base font-normal text-muted-foreground tabular-nums">
                {group.projects.length}
              </span>
            </h2>
            <ul className="grid gap-6 lg:grid-cols-2">
              {group.projects.map((project) => (
                <li key={project._id}>
                  <ProjectCard project={project} heading="h3" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
