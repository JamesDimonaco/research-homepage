import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import type { Conference } from "@research-homepage/cms";
import { ConferenceCard, PageHeader } from "@research-homepage/components";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@research-homepage/ui";

export const generateMetadata = () =>
  sectionMetadata("conference", {
    title: "Talks",
    description:
      "Conference talks and presentations by Dr. Nicholas Dimonaco on pangenomics, gene clustering, and genome annotation.",
  });

const conferencesQuery = `*[_type == "conference"] | order(coalesce(order, 0), featured desc, date desc) {
  ...,
  "relatedPublication": relatedPublication->
}`;

export default async function ConferencesPage() {
  const conferences = await sanityFetch<Conference[]>({ query: conferencesQuery });

  const firstRecentYear = new Date().getFullYear() - 2;
  const ofType = (...types: Conference["type"][]) =>
    conferences.filter((c) => types.includes(c.type));

  // A tab with no talks is left out.
  const tabs = [
    { value: "all", label: "All", title: "All talks", talks: conferences },
    {
      value: "recent",
      label: "Recent",
      title: "Recent presentations",
      talks: conferences.filter((c) => new Date(c.date).getFullYear() >= firstRecentYear),
    },
    { value: "keynote", label: "Keynotes", title: "Keynote presentations", talks: ofType("keynote") },
    { value: "invited", label: "Invited", title: "Invited talks", talks: ofType("invited") },
    {
      value: "other",
      label: "Other",
      title: "Workshops and seminars",
      talks: ofType("workshop", "poster", "panel", "seminar"),
    },
  ].filter((tab) => tab.talks.length > 0);

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Talks & Presentations">
        Sharing research insights and findings at conferences, workshops, and seminars worldwide.
      </PageHeader>

      {conferences.length === 0 ? (
        <p className="text-muted-foreground">No talks yet.</p>
      ) : (
        <Tabs defaultValue="all" className="gap-8">
          <TabsList aria-label="Filter talks" className="h-auto! max-w-full flex-wrap justify-start">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="h-9 flex-none px-3">
                {tab.label}
                <span className="font-mono text-xs tabular-nums">{tab.talks.length}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {tabs.map((tab) => (
            <TabsContent key={tab.value} value={tab.value}>
              <h2 className="mb-6 text-2xl font-semibold">{tab.title}</h2>
              <ul className="grid gap-6 lg:grid-cols-2">
                {tab.talks.map((conference) => (
                  <li key={conference._id}>
                    <ConferenceCard conference={conference} heading="h3" />
                  </li>
                ))}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
}
