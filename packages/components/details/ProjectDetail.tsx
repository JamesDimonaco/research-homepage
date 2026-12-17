import type { Project } from "@research-homepage/cms";
import { safeUrl } from "@research-homepage/cms";
import { formatMonth, humanise } from "../format";
import RichText from "../media/RichText";
import {
  DetailPage,
  DetailSection,
  ExternalLink,
  Facts,
  LinkButtons,
  TagList,
} from "./DetailPage";

export default function ProjectDetail({ project }: { project: Project }) {
  const { funding } = project;

  return (
    <DetailPage
      back={{ href: "/projects", label: "All projects" }}
      meta={[
        humanise(project.status),
        project.startDate &&
          `${formatMonth(project.startDate)}${project.endDate ? ` to ${formatMonth(project.endDate)}` : ""}`,
        project.featured && "Featured",
      ]}
      title={project.title}
      lead={project.summary}
      image={project.image}
    >
      {project.description && (
        <DetailSection title="Description">
          <RichText value={project.description} />
        </DetailSection>
      )}

      {(funding?.source || funding?.amount || funding?.grantNumber) && (
        <DetailSection title="Funding">
          <Facts
            rows={[
              ["Source", funding.source],
              ["Amount", funding.amount],
              ["Grant number", funding.grantNumber],
            ]}
          />
        </DetailSection>
      )}

      {project.collaborators && project.collaborators.length > 0 && (
        <DetailSection title="Collaborators">
          <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {project.collaborators.map((person, index) => {
              const url = safeUrl(person.url);
              return (
                <li key={person._key || index}>
                  <p className="font-medium">
                    {url ? <ExternalLink href={url}>{person.name}</ExternalLink> : person.name}
                  </p>
                  {(person.role || person.institution) && (
                    <p className="text-sm text-muted-foreground">
                      {[person.role, person.institution].filter(Boolean).join(", ")}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </DetailSection>
      )}

      {project.publications && project.publications.length > 0 && (
        <DetailSection title="Related publications">
          <ul className="space-y-3">
            {project.publications.map((paper) => {
              const url = safeUrl(paper.googleScholarLink);
              const year = paper.publicationDate
                ? new Date(paper.publicationDate).getUTCFullYear()
                : paper.year;
              return (
                <li key={paper._id}>
                  {url ? <ExternalLink href={url}>{paper.title}</ExternalLink> : paper.title}
                  {year && (
                    <span className="font-mono text-sm text-muted-foreground"> {year}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </DetailSection>
      )}

      {project.links && project.links.length > 0 && (
        <DetailSection title="Links">
          <LinkButtons links={project.links} />
        </DetailSection>
      )}

      {project.keywords && project.keywords.length > 0 && (
        <DetailSection title="Keywords">
          <TagList tags={project.keywords} />
        </DetailSection>
      )}
    </DetailPage>
  );
}
