import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import type { Blog } from "@research-homepage/cms";
import { BlogCard, PageHeader } from "@research-homepage/components";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@research-homepage/ui";

export const generateMetadata = () =>
  sectionMetadata("blog", {
    title: "Blog",
    description:
      "Posts by Dr. Nicholas Dimonaco on computational biology, bioinformatics, and research software.",
  });

const blogQuery = `*[_type == "blog" && draft != true] | order(publishedAt desc) {
  _id,
  title,
  slug,
  publishedAt,
  excerpt,
  featuredImage,
  categories,
  tags,
  author,
  readingTime,
  featured
}`;

const CATEGORY_LABELS: Record<string, string> = {
  research: "Research",
  tutorial: "Tutorials",
  opinion: "Opinion",
  technical: "Technical",
  career: "Career",
  personal: "Personal",
};

function PostGrid({ posts, featured = false }: { posts: Blog[]; featured?: boolean }) {
  return (
    <ul className={featured ? "grid gap-6 lg:grid-cols-2" : "grid gap-6 md:grid-cols-2 lg:grid-cols-3"}>
      {posts.map((post) => (
        <li key={post._id}>
          <BlogCard post={post} featured={featured} heading="h3" />
        </li>
      ))}
    </ul>
  );
}

export default async function BlogPage() {
  const posts = await sanityFetch<Blog[]>({ query: blogQuery });

  const categories = Array.from(new Set(posts.flatMap((post) => post.categories || [])));
  const inCategory = (category: string) =>
    posts.filter((post) => post.categories?.includes(category));
  const featuredPosts = posts.filter((post) => post.featured);

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Blog">
        Thoughts, tutorials, and insights on research, technology, and academia.
      </PageHeader>

      {posts.length === 0 ? (
        <p className="text-muted-foreground">No blog posts yet.</p>
      ) : (
        <Tabs defaultValue="all" className="gap-8">
          <TabsList aria-label="Filter posts" className="h-auto! max-w-full flex-wrap justify-start">
            <TabsTrigger value="all" className="h-9 flex-none px-3">
              All posts
              <span className="font-mono text-xs tabular-nums">{posts.length}</span>
            </TabsTrigger>
            {categories.map((category) => (
              <TabsTrigger key={category} value={category} className="h-9 flex-none px-3">
                {CATEGORY_LABELS[category] || category}
                <span className="font-mono text-xs tabular-nums">{inCategory(category).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="all" className="space-y-12">
            {featuredPosts.length > 0 && (
              <section>
                <h2 className="mb-6 text-2xl font-semibold">Featured posts</h2>
                <PostGrid posts={featuredPosts} featured />
              </section>
            )}
            <section>
              <h2 className="mb-6 text-2xl font-semibold">All posts</h2>
              <PostGrid posts={posts} />
            </section>
          </TabsContent>

          {categories.map((category) => (
            <TabsContent key={category} value={category}>
              <h2 className="mb-6 text-2xl font-semibold">
                {CATEGORY_LABELS[category] || category}
              </h2>
              <PostGrid posts={inCategory(category)} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
