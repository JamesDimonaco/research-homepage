import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/client";
import type { News } from "@research-homepage/cms";
import { NewsDetail } from "@research-homepage/components";

interface Props {
  params: Promise<{ slug: string }>;
}

const getNews = (slug: string) =>
  sanityFetch<News | null>({
    query: `*[_type == "news" && slug.current == $slug && draft != true][0] {
  ...,
  "relatedProject": relatedProject->{ title, slug },
  "relatedPublication": relatedPublication->{ title, googleScholarLink },
  "relatedTool": relatedTool->{ name, githubLink }
}`,
    params: { slug },
  });

export async function generateStaticParams() {
  const items = await sanityFetch<{ slug: { current: string } }[]>({
    query: `*[_type == "news" && defined(slug.current) && draft != true]{ slug }`,
  });

  return items.map((item) => ({ slug: item.slug.current }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const news = await getNews((await params).slug);
  return news ? { title: news.title, description: news.summary } : {};
}

export default async function NewsItemPage({ params }: Props) {
  const news = await getNews((await params).slug);
  if (!news) notFound();

  return <NewsDetail news={news} />;
}
