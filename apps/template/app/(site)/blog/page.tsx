import type { Metadata } from "next";
import { sanityFetch } from "@/sanity/lib/client";
import { BlogCard, PageHeader } from "@research-homepage/components";
import type { Blog } from "@research-homepage/cms";

export const metadata: Metadata = {
  title: "Blog",
};

export default async function BlogPage() {
  const items = await sanityFetch<Blog[]>({
    query: `*[_type == "blog" && draft != true] | order(featured desc, publishedAt desc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Blog" />

      {items?.length ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item._id}>
              <BlogCard post={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">No blog posts yet. Add some in Sanity Studio.</p>
      )}
    </div>
  );
}
