import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/client";
import type { Dataset } from "@research-homepage/cms";
import { DatasetDetail } from "@research-homepage/components";

interface Props {
  params: Promise<{ slug: string }>;
}

const getDataset = (slug: string) =>
  sanityFetch<Dataset | null>({
    query: `*[_type == "dataset" && slug.current == $slug][0] {
  ...,
  "relatedProject": relatedProject->{ title, slug },
  "relatedPublication": relatedPublication->{ title, googleScholarLink }
}`,
    params: { slug },
  });

export async function generateStaticParams() {
  const items = await sanityFetch<{ slug: { current: string } }[]>({
    query: `*[_type == "dataset" && defined(slug.current)]{ slug }`,
  });

  return items.map((item) => ({ slug: item.slug.current }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const dataset = await getDataset((await params).slug);
  return dataset ? { title: dataset.title, description: dataset.description } : {};
}

export default async function DatasetPage({ params }: Props) {
  const dataset = await getDataset((await params).slug);
  if (!dataset) notFound();

  return <DatasetDetail dataset={dataset} />;
}
