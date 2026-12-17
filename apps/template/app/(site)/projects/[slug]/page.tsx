import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/client";
import type { Project } from "@research-homepage/cms";
import { ProjectDetail } from "@research-homepage/components";

interface Props {
  params: Promise<{ slug: string }>;
}

const getProject = (slug: string) =>
  sanityFetch<Project | null>({
    query: `*[_type == "project" && slug.current == $slug][0] {
  ...,
  "publications": publications[]->{ _id, title, year, publicationDate, googleScholarLink }
}`,
    params: { slug },
  });

export async function generateStaticParams() {
  const items = await sanityFetch<{ slug: { current: string } }[]>({
    query: `*[_type == "project" && defined(slug.current)]{ slug }`,
  });

  return items.map((item) => ({ slug: item.slug.current }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  return project ? { title: project.title, description: project.summary } : {};
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project) notFound();

  return <ProjectDetail project={project} />;
}
