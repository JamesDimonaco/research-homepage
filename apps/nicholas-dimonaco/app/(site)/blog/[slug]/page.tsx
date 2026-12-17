import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { sanityFetch } from "@/sanity/lib/client";
import type { Blog } from "@research-homepage/cms";
import { BlogDetail } from "@research-homepage/components";

interface Props {
  params: Promise<{ slug: string }>;
}

const getPost = (slug: string) =>
  sanityFetch<Blog | null>({
    query: `*[_type == "blog" && slug.current == $slug && draft != true][0] {
  ...,
  "relatedPosts": relatedPosts[]->{ _id, title, slug, excerpt }
}`,
    params: { slug },
  });

export async function generateStaticParams() {
  const items = await sanityFetch<{ slug: { current: string } }[]>({
    query: `*[_type == "blog" && defined(slug.current) && draft != true]{ slug }`,
  });

  return items.map((item) => ({ slug: item.slug.current }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? { title: post.title, description: post.excerpt } : {};
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();

  return <BlogDetail post={post} />;
}
