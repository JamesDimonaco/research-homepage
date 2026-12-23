import { sanityFetch, sectionMetadata } from "@/sanity/lib/client";
import { PageHeader, TeamList } from "@research-homepage/components";
import type { TeamMember } from "@research-homepage/cms";

export const generateMetadata = () =>
  sectionMetadata("teamMember", {
    title: "Team",
    description:
      "The people who work with Researcher Name.",
  });

export default async function TeamPage() {
  const members = await sanityFetch<TeamMember[]>({
    // Members with no order set go after the numbered ones.
    query: `*[_type == "teamMember"] | order(coalesce(order, 9999) asc, name asc)`,
  });

  return (
    <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 lg:px-8">
      <PageHeader title="Team" />

      {members?.length ? (
        <TeamList members={members} />
      ) : (
        <p className="text-muted-foreground">
          No team members yet. Add some in Sanity Studio.
        </p>
      )}
    </div>
  );
}
