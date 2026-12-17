import Link from "next/link";
import type { Dataset } from "@research-homepage/cms";
import { normaliseDoi, safeUrl } from "@research-homepage/cms";
import { ACCESS_LABELS } from "../cards/DatasetCard";
import { formatMonth, humanise } from "../format";
import CopyButton from "../media/CopyButton";
import RichText from "../media/RichText";
import {
  DetailPage,
  DetailSection,
  ExternalLink,
  Facts,
  LinkButtons,
  TagList,
} from "./DetailPage";

const ACCESS_NOTES: Partial<Record<Dataset["accessType"], string>> = {
  registration: "You need to register before you can download this dataset.",
  request: "You need to ask for access to this dataset.",
  restricted: "Access to this dataset is restricted. Contact the author to ask about it.",
};

const REPOSITORY_LABELS: Record<Dataset["accessType"], string> = {
  open: "View in repository",
  registration: "Register and download",
  request: "Request access",
  restricted: "View in repository",
};

export default function DatasetDetail({ dataset }: { dataset: Dataset }) {
  const doi = normaliseDoi(dataset.doi);
  const paper = dataset.relatedPublication;
  const paperUrl = safeUrl(paper?.googleScholarLink);
  const note = ACCESS_NOTES[dataset.accessType];

  return (
    <DetailPage
      back={{ href: "/datasets", label: "All datasets" }}
      meta={[
        humanise(dataset.dataType),
        ACCESS_LABELS[dataset.accessType],
        dataset.version && `Version ${dataset.version}`,
        dataset.featured && "Featured",
      ]}
      title={dataset.title}
      lead={dataset.description}
      image={dataset.image}
    >
      <DetailSection title="About this dataset">
        <Facts
          rows={[
            ["Released", formatMonth(dataset.releaseDate)],
            ["Size", dataset.size?.fileSize],
            ["Samples", dataset.size?.samples],
            ["Licence", dataset.license],
            ["Access", ACCESS_LABELS[dataset.accessType]],
            [
              "DOI",
              doi && (
                <ExternalLink href={`https://doi.org/${doi}`}>
                  <span className="font-mono text-sm">{doi}</span>
                </ExternalLink>
              ),
            ],
          ]}
        />
      </DetailSection>

      {dataset.longDescription && (
        <DetailSection title="Description">
          <RichText value={dataset.longDescription} />
        </DetailSection>
      )}

      <DetailSection title="Get the data">
        <div className="space-y-4">
          {note && <p className="max-w-[70ch]">{note}</p>}
          <LinkButtons
            links={[
              {
                title: "Download dataset",
                url: dataset.accessType === "open" ? dataset.downloadUrl : undefined,
                primary: true,
              },
              { title: REPOSITORY_LABELS[dataset.accessType], url: dataset.repositoryUrl },
              { title: "Read the paper", url: dataset.paperUrl },
            ]}
          />
        </div>
      </DetailSection>

      {dataset.citationText && (
        <DetailSection title="Citation">
          <div className="space-y-3">
            <pre
              tabIndex={0}
              className="max-w-[70ch] rounded-lg border bg-muted p-4 font-mono text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap"
            >
              {dataset.citationText}
            </pre>
            <CopyButton
              text={dataset.citationText}
              label="Copy citation"
              copiedLabel="Citation copied"
            />
          </div>
        </DetailSection>
      )}

      {(dataset.relatedProject || paper) && (
        <DetailSection title="Related work">
          <Facts
            rows={[
              [
                "Project",
                dataset.relatedProject && (
                  <Link
                    href={`/projects/${dataset.relatedProject.slug.current}`}
                    className="text-link"
                  >
                    {dataset.relatedProject.title}
                  </Link>
                ),
              ],
              [
                "Publication",
                paper &&
                  (paperUrl ? (
                    <ExternalLink href={paperUrl}>{paper.title}</ExternalLink>
                  ) : (
                    paper.title
                  )),
              ],
            ]}
          />
        </DetailSection>
      )}

      {dataset.tags && dataset.tags.length > 0 && (
        <DetailSection title="Keywords">
          <TagList tags={dataset.tags} />
        </DetailSection>
      )}
    </DetailPage>
  );
}
