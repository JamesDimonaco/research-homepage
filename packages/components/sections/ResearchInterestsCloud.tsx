import { ResearchInterest } from "@research-homepage/cms";

interface ResearchInterestsCloudProps {
  interests: ResearchInterest[];
}

const CATEGORY_LABELS: Record<ResearchInterest["category"], string> = {
  primary: "Primary research",
  methodology: "Methods",
  application: "Applications",
  technology: "Technologies",
  theory: "Theory",
  interdisciplinary: "Interdisciplinary",
};

export default function ResearchInterestsCloud({ interests }: ResearchInterestsCloudProps) {
  const active = (interests || []).filter((i) => i.active);
  if (active.length === 0) return null;

  const groups = (Object.keys(CATEGORY_LABELS) as ResearchInterest["category"][])
    .map((category) => ({
      category,
      items: active
        .filter((i) => i.category === category)
        .sort((a, b) => (b.weight || 5) - (a.weight || 5)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <section className="py-12 md:py-16">
      <div className="container mx-auto px-4 md:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-semibold md:text-3xl">
          Research interests
        </h2>
        <dl className="max-w-4xl divide-y border-y">
          {groups.map((group) => (
            <div
              key={group.category}
              className="grid gap-x-10 gap-y-2 py-5 sm:grid-cols-[11rem_1fr]"
            >
              <dt className="text-sm text-muted-foreground sm:pt-0.5">
                {CATEGORY_LABELS[group.category]}
              </dt>
              <dd>
                <ul className="space-y-3">
                  {group.items.map((interest) => (
                    <li key={interest._id}>
                      <span className="font-medium">{interest.keyword}</span>
                      {interest.description && (
                        <p className="max-w-[65ch] text-sm text-muted-foreground">
                          {interest.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
