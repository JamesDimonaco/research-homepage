import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/client";
import type { Conference } from "@research-homepage/cms";
import { ConferenceDetail } from "@research-homepage/components";

interface Props {
  params: Promise<{ slug: string }>;
}

const getConference = (slug: string) =>
  sanityFetch<Conference | null>({
    query: `*[_type == "conference" && slug.current == $slug][0] {
  ...,
  "relatedPublication": relatedPublication->{ _id, title, year, publicationDate, googleScholarLink }
}`,
    params: { slug },
  });

export async function generateStaticParams() {
  const items = await sanityFetch<{ slug: { current: string } }[]>({
    query: `*[_type == "conference" && defined(slug.current)]{ slug }`,
  });

  return items.map((item) => ({ slug: item.slug.current }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const conference = await getConference((await params).slug);
  if (!conference) return {};
  // The abstract is optional. Without one, the page keeps the site description.
  return {
    title: conference.title,
    ...(conference.abstract && { description: conference.abstract }),
  };
}

export default async function ConferencePage({ params }: Props) {
  const conference = await getConference((await params).slug);
  if (!conference) notFound();

  return <ConferenceDetail conference={conference} />;
}
