import type { Metadata } from "next";
import { sanityFetch } from "@/sanity/lib/client";
import { TeamList } from "@research-homepage/components";
import type { TeamMember } from "@research-homepage/cms";

export const metadata: Metadata = {
  title: "Team",
};

export default async function TeamPage() {
  const members = await sanityFetch<TeamMember[]>({
    // Members with no order set go after the numbered ones.
    query: `*[_type == "teamMember"] | order(coalesce(order, 9999) asc, name asc)`,
  });

  return (
    <div className="container mx-auto px-4 md:px-6 lg:px-8 py-16">
      <h1 className="text-4xl md:text-5xl font-bold mb-8">Team</h1>

      {members?.length ? (
        <TeamList members={members} />
      ) : (
        <p className="text-muted-foreground text-center py-12">
          No team members yet. Add some in Sanity Studio.
        </p>
      )}
    </div>
  );
}
