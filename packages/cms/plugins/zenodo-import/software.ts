import { normaliseDoi } from "../orcid-import/openalex";
import { baseId, GITHUB_REPO, isReleaseCopy, repoKey } from "../github-import/github";
import { stripHtml, type ZenodoRecord } from "./zenodo";

// Sanity returns unset fields as null.
export interface ExistingTool {
  _id: string;
  name?: string | null;
  githubLink?: string | null;
  doi?: string | null;
}

export type SoftwarePlan =
  | { kind: "new"; sameRepoAs?: string }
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

export interface ToolDocument {
  _id: string;
  _type: "tool";
  name: string;
  description?: string;
  githubLink?: string;
  doi: string;
}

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

export function mapSoftware(record: ZenodoRecord): ZenodoSoftware | null {
  const title = record.metadata?.title?.trim();
  // Zenodo's GitHub integration titles a release "owner/repo: tag".
  const name = title?.match(/^[\w.-]+\/([\w.-]+): \S/)?.[1] ?? title;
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
  // Repos already given a new Tool by an earlier record, with its name.
  const planned = new Map<string, string>();

  return software.map((s): ZenodoSoftware => {
    const onSite =
      dois.has(s.doi) ||
      (!!s.versionDoi && dois.has(s.versionDoi)) ||
      ids.has(s.documentId);
    if (onSite) return { ...s, plan: { kind: "on-site" } };

    const key = s.githubLink && repoKey(s.githubLink);
    const links = (t: ExistingTool) => !!t.githubLink && repoKey(t.githubLink) === key;
    // The DOI goes on the regular draft, so only a published or draft copy can
    // be the match. A release copy alone means the repo is on the site.
    const match = key ? tools.find((t) => !isReleaseCopy(t._id) && links(t)) : undefined;
    if (key && !match && tools.some(links)) return { ...s, plan: { kind: "on-site" } };
    if (!match) {
      const sameRepoAs = key ? planned.get(key) : undefined;
      if (sameRepoAs) return { ...s, plan: { kind: "new", sameRepoAs } };
      if (key) planned.set(key, s.name);
      return { ...s, plan: { kind: "new" } };
    }

    const toolId = baseId(match._id);
    const copies = tools.filter((t) => baseId(t._id) === toolId);
    // Any copy of the Tool may hold a DOI. Never replace one.
    const hasDoi = claimed.has(toolId) || copies.some((t) => t.doi);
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
