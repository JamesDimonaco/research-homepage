import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import type { News } from "@research-homepage/cms";
import { NewsCard, PageHeader } from "@research-homepage/components";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@research-homepage/ui";

export const generateMetadata = () =>
  sectionMetadata("news", {
    title: "News",
    description:
      "Research updates, software releases, and announcements from Dr. Nicholas Dimonaco.",
  });

const newsQuery = `*[_type == "news" && draft != true] | order(date desc) {
  ...,
  "relatedProject": relatedProject->{title, slug},
  "relatedPublication": relatedPublication->{title},
  "relatedTool": relatedTool->{name}
}`;

const CATEGORY_LABELS: Record<News["category"], string> = {
  research: "Research updates",
  software: "Software releases",
  publication: "Publications",
  award: "Awards and recognition",
  conference: "Conferences and talks",
  general: "General news",
  lab: "Lab news",
};

const RECENT_COUNT = 6;

function NewsGrid({ items, featured = false }: { items: News[]; featured?: boolean }) {
  return (
    <ul className={featured ? "grid gap-6 lg:grid-cols-2" : "grid gap-6 md:grid-cols-2 lg:grid-cols-3"}>
      {items.map((item) => (
        <li key={item._id}>
          <NewsCard news={item} featured={featured} heading="h3" />
        </li>
      ))}
    </ul>
  );
}

export default async function NewsPage() {
  const news = await sanityFetch<News[]>({ query: newsQuery });

  const categories = Array.from(new Set(news.map((item) => item.category)));
  const inCategory = (category: News["category"]) =>
    news.filter((item) => item.category === category);
  const featuredNews = news.filter((item) => item.featured);

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="News & Updates">
        Latest research updates, software releases, publications, and announcements.
      </PageHeader>

      {news.length === 0 ? (
        <p className="text-muted-foreground">No news yet.</p>
      ) : (
        <Tabs defaultValue="all" className="gap-8">
          <TabsList aria-label="Filter news" className="h-auto! max-w-full flex-wrap justify-start">
            <TabsTrigger value="all" className="h-9 flex-none px-3">
              All news
              <span className="font-mono text-xs tabular-nums">{news.length}</span>
            </TabsTrigger>
            {categories.map((category) => (
              <TabsTrigger key={category} value={category} className="h-9 flex-none px-3">
                {CATEGORY_LABELS[category]}
                <span className="font-mono text-xs tabular-nums">{inCategory(category).length}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="all" className="space-y-12">
            {featuredNews.length > 0 && (
              <section>
                <h2 className="mb-6 text-2xl font-semibold">Featured updates</h2>
                <NewsGrid items={featuredNews} featured />
              </section>
            )}
            <section>
              <h2 className="mb-6 text-2xl font-semibold">Recent updates</h2>
              <NewsGrid items={news.slice(0, RECENT_COUNT)} />
            </section>
            {news.length > RECENT_COUNT && (
              <section>
                <h2 className="mb-6 text-2xl font-semibold">Earlier updates</h2>
                <NewsGrid items={news.slice(RECENT_COUNT)} />
              </section>
            )}
          </TabsContent>

          {categories.map((category) => (
            <TabsContent key={category} value={category}>
              <h2 className="mb-6 text-2xl font-semibold">{CATEGORY_LABELS[category]}</h2>
              <NewsGrid items={inCategory(category)} />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
