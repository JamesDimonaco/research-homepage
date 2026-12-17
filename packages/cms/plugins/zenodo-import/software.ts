import { normaliseDoi } from "../orcid-import/openalex";
import { normaliseGithubLink } from "../github-import/github";
import { stripHtml, type ZenodoRecord } from "./zenodo";

// Sanity returns unset fields as null.
export interface ExistingTool {
  _id: string;
  name?: string | null;
  githubLink?: string | null;
  doi?: string | null;
}

export type SoftwarePlan =
  | { kind: "new" }
  | { kind: "add-doi"; toolId: string; toolName: string }
  | { kind: "on-site" };

export interface ZenodoSoftware {
  recordId: string;
  // Built from the concept id, which every release of the software shares.
  documentId: string;
  name: string;
  description?: string;
  // The concept DOI, which always resolves to the latest release.
  doi: string;
  versionDoi?: string;
  githubLink?: string;
  plan: SoftwarePlan;
}

export type StoredDocument = Record<string, unknown> & {
  _id: string;
  _type: string;
};

export interface ToolDocument {
  _id: string;
  _type: "tool";
  name: string;
  description?: string;
  githubLink?: string;
  doi: string;
}

const GITHUB_REPO = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i;

/**
 * Zenodo's GitHub integration links each release back to its repo with
 * "isSupplementTo". Other GitHub links on a record are only citations.
 */
export function githubLinkFromRecord(record: ZenodoRecord): string | undefined {
  for (const related of record.metadata?.related_identifiers ?? []) {
    if (related.relation !== "isSupplementTo") continue;
    const match = related.identifier?.trim().match(GITHUB_REPO);
    if (match) return `https://github.com/${match[1]}/${match[2]}`;
  }
  return undefined;
}

/** "owner/repo" for any link into a GitHub repo, so subpaths still match. */
function repoKey(link: string): string {
  const match = link.trim().match(GITHUB_REPO);
  return match ? `${match[1]}/${match[2]}`.toLowerCase() : normaliseGithubLink(link);
}

export function mapSoftware(record: ZenodoRecord): ZenodoSoftware | null {
  const name = record.metadata?.title?.trim();
  const versionDoi = normaliseDoi(record.doi);
  const doi = normaliseDoi(record.conceptdoi) || versionDoi;
  if (record.id === undefined || record.id === "" || !name || !doi) return null;

  const recordId = String(record.id);
  const description = record.metadata?.description
    ? stripHtml(record.metadata.description) || undefined
    : undefined;
  const githubLink = githubLinkFromRecord(record);

  return {
    recordId,
    documentId: `zenodo-${record.conceptrecid || recordId}`,
    name,
    ...(description ? { description } : {}),
    doi,
    ...(versionDoi ? { versionDoi } : {}),
    ...(githubLink ? { githubLink } : {}),
    plan: { kind: "new" },
  };
}

const baseId = (id: string) => id.replace(/^drafts\./, "");

/**
 * Decides what an import does with each software record. `tools` holds every
 * Tool, drafts included, so a Tool may appear twice under one base id.
 */
export function planSoftware(
  software: ZenodoSoftware[],
  tools: ExistingTool[],
): ZenodoSoftware[] {
  const dois = new Set(tools.map((t) => normaliseDoi(t.doi)).filter(Boolean));
  const ids = new Set(tools.map((t) => baseId(t._id)));
  // setIfMissing keeps only the first DOI, so later matches change nothing.
  const claimed = new Set<string>();

  return software.map((s): ZenodoSoftware => {
    const onSite =
      dois.has(s.doi) ||
      (!!s.versionDoi && dois.has(s.versionDoi)) ||
      ids.has(s.documentId);
    if (onSite) return { ...s, plan: { kind: "on-site" } };

    const key = s.githubLink && repoKey(s.githubLink);
    const match = key
      ? tools.find((t) => t.githubLink && repoKey(t.githubLink) === key)
      : undefined;
    if (!match) return { ...s, plan: { kind: "new" } };

    const toolId = baseId(match._id);
    // Either copy of the Tool may hold a DOI. Never replace one.
    const hasDoi =
      claimed.has(toolId) || tools.some((t) => baseId(t._id) === toolId && t.doi);
    claimed.add(toolId);
    return {
      ...s,
      plan: hasDoi
        ? { kind: "on-site" }
        : { kind: "add-doi", toolId, toolName: match.name || s.name },
    };
  });
}

export function softwareToTool(s: ZenodoSoftware): ToolDocument {
  return {
    _id: `drafts.${s.documentId}`,
    _type: "tool",
    name: s.name,
    ...(s.description ? { description: s.description } : {}),
    ...(s.githubLink ? { githubLink: s.githubLink } : {}),
    doi: s.doi,
  };
}

/** A published document as a new draft, so an edit stays unpublished. */
export function draftCopy(published: StoredDocument): StoredDocument {
  const { _rev, _createdAt, _updatedAt, ...fields } = published;
  return { ...fields, _id: `drafts.${published._id}` };
}
