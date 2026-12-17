import { normaliseDoi } from "../orcid-import/openalex";

const ZENODO_API = "https://zenodo.org/api/records";
const ZENODO_RECORD_PAGE = "https://zenodo.org/records";
const PAGE_SIZE = 25;
// Zenodo allows 30 requests a minute without a login, so one run stays under it.
const MAX_PAGES = 20;

export type DatasetLicense =
  | "CC0"
  | "CC-BY-4.0"
  | "CC-BY-SA-4.0"
  | "CC-BY-NC-4.0"
  | "MIT"
  | "Apache-2.0"
  | "GPL-3.0";

export type DatasetAccessType = "open" | "restricted";

export interface ZenodoRecord {
  id?: number | string;
  doi?: string;
  conceptdoi?: string;
  conceptrecid?: number | string;
  metadata?: {
    title?: string;
    version?: string;
    publication_date?: string;
    license?: { id?: string };
    access_right?: string;
    description?: string;
    resource_type?: { type?: string };
    related_identifiers?: { identifier?: string; relation?: string }[];
  };
  links?: { self_html?: string };
}

interface ZenodoResponse {
  hits?: { hits?: ZenodoRecord[] };
  links?: { next?: string };
}

export interface ZenodoDataset {
  recordId: string;
  // Built from the concept id, which every version of a record shares.
  documentId: string;
  title: string;
  slug: string;
  doi?: string;
  conceptDoi?: string;
  version?: string;
  releaseDate?: string;
  description?: string;
  repositoryUrl: string;
  license?: DatasetLicense;
  zenodoLicenseId?: string;
  accessType?: DatasetAccessType;
  alreadyExists: boolean;
}

export interface DatasetDocument {
  _id: string;
  _type: "dataset";
  title: string;
  slug: { _type: "slug"; current: string };
  doi?: string;
  version?: string;
  releaseDate?: string;
  description?: string;
  repositoryUrl: string;
  license?: DatasetLicense;
  accessType?: DatasetAccessType;
  featured: false;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeEntity(match: string, body: string): string {
  if (!body.startsWith("#")) return ENTITIES[body.toLowerCase()] ?? match;
  const isHex = body[1]?.toLowerCase() === "x";
  const code = parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
}

/**
 * Zenodo descriptions are HTML. The site renders the result as text only, so
 * this aims for readable plain text, not for sanitised markup.
 */
export function stripHtml(html: string): string {
  return (
    html
      .replace(/<(script|style)\b[\s\S]*?(<\/\1\s*>|$)/gi, "")
      .replace(/<!--[\s\S]*?(-->|$)/g, "")
      // A newline in HTML source is only a space; real breaks come from tags.
      .replace(/\s+/g, " ")
      .replace(
        /<br\s*\/?>|<\/?(p|div|li|ul|ol|h[1-6]|tr|table|blockquote|pre|section|article)\b[^>]*>/gi,
        "\n",
      )
      .replace(/<[^>]*>/g, "")
      // One pass, so "&amp;lt;" decodes to "&lt;" and not to "<".
      .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, decodeEntity)
      .split("\n")
      .map((line) => line.replace(/ +/g, " ").trim())
      .filter(Boolean)
      .join("\n")
  );
}

const LICENSES: Record<string, DatasetLicense> = {
  "cc-zero": "CC0",
  "cc0-1.0": "CC0",
  "cc-by-4.0": "CC-BY-4.0",
  "cc-by-sa-4.0": "CC-BY-SA-4.0",
  "cc-by-nc-4.0": "CC-BY-NC-4.0",
  mit: "MIT",
  "mit-license": "MIT",
  "apache-2.0": "Apache-2.0",
  "gpl-3.0": "GPL-3.0",
  "gpl-3.0-only": "GPL-3.0",
  "gpl-3.0-or-later": "GPL-3.0",
};

export function mapLicense(zenodoId?: string): DatasetLicense | undefined {
  if (!zenodoId) return undefined;
  const key = zenodoId.trim().toLowerCase();
  return Object.hasOwn(LICENSES, key) ? LICENSES[key] : undefined;
}

export function mapAccessType(
  accessRight?: string,
): DatasetAccessType | undefined {
  return accessRight === "open" || accessRight === "restricted"
    ? accessRight
    : undefined;
}

export function fullDate(value?: string): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 96)
    .replace(/-+$/, "");
}

export function mapRecord(record: ZenodoRecord): ZenodoDataset | null {
  const meta = record.metadata;
  const title = meta?.title?.trim();
  if (record.id === undefined || record.id === "" || !title) return null;

  const recordId = String(record.id);
  const zenodoLicenseId = meta?.license?.id || undefined;

  return {
    recordId,
    documentId: `zenodo-${record.conceptrecid || recordId}`,
    title,
    slug: slugify(title),
    doi: normaliseDoi(record.doi),
    conceptDoi: normaliseDoi(record.conceptdoi),
    version: meta?.version || undefined,
    releaseDate: fullDate(meta?.publication_date),
    description: meta?.description
      ? stripHtml(meta.description) || undefined
      : undefined,
    repositoryUrl:
      record.links?.self_html ||
      `${ZENODO_RECORD_PAGE}/${encodeURIComponent(recordId)}`,
    license: mapLicense(zenodoLicenseId),
    zenodoLicenseId,
    accessType: mapAccessType(meta?.access_right),
    alreadyExists: false,
  };
}

export function splitRecords(records: ZenodoRecord[]): {
  datasets: ZenodoDataset[];
  software: ZenodoRecord[];
} {
  const datasets: ZenodoDataset[] = [];
  const software: ZenodoRecord[] = [];
  for (const record of records) {
    const type = record.metadata?.resource_type?.type;
    if (type === "software") software.push(record);
    if (type !== "dataset") continue;
    const mapped = mapRecord(record);
    if (mapped) datasets.push(mapped);
  }
  return { datasets, software };
}

/**
 * A Zenodo record has a DOI per version and a concept DOI for all versions.
 * The site may hold either, so both count as "already on site". So does an
 * earlier import of any version (draft or published) under its document id.
 */
export function flagExisting(
  datasets: ZenodoDataset[],
  existingDois: string[],
  existingIds: string[],
): ZenodoDataset[] {
  const dois = new Set(existingDois.map((d) => normaliseDoi(d)));
  const ids = new Set(existingIds.map((id) => id.replace(/^drafts\./, "")));
  return datasets.map((d) => ({
    ...d,
    alreadyExists:
      (!!d.doi && dois.has(d.doi)) ||
      (!!d.conceptDoi && dois.has(d.conceptDoi)) ||
      ids.has(d.documentId),
  }));
}

export function toDatasetDocument(d: ZenodoDataset): DatasetDocument {
  return {
    _id: `drafts.${d.documentId}`,
    _type: "dataset",
    title: d.title,
    slug: { _type: "slug", current: d.slug },
    ...(d.doi ? { doi: d.doi } : {}),
    ...(d.version ? { version: d.version } : {}),
    ...(d.releaseDate ? { releaseDate: d.releaseDate } : {}),
    ...(d.description ? { description: d.description } : {}),
    repositoryUrl: d.repositoryUrl,
    ...(d.license ? { license: d.license } : {}),
    ...(d.accessType ? { accessType: d.accessType } : {}),
    featured: false,
  };
}

/** Every Zenodo record that lists this ORCID iD as a creator, all types. */
export async function fetchZenodoRecords(
  orcidId: string,
): Promise<ZenodoRecord[]> {
  const query = encodeURIComponent(`creators.orcid:"${orcidId}"`);
  let url: string | undefined = `${ZENODO_API}?q=${query}&size=${PAGE_SIZE}`;
  const records: ZenodoRecord[] = [];

  for (let page = 0; url && page < MAX_PAGES; page += 1) {
    // Zenodo answers 403 when the Accept header is missing.
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      throw new Error(
        res.status === 429
          ? "Zenodo is rate-limiting. Wait a minute and try again."
          : `Zenodo request failed (${res.status}).`,
      );
    }
    const json = (await res.json()) as ZenodoResponse;
    const batch = Array.isArray(json.hits?.hits) ? json.hits.hits : [];
    if (!batch.length) break;
    records.push(...batch);

    const next: string | undefined = json.links?.next;
    url = next?.startsWith(`${ZENODO_API}?`) ? next : undefined;
  }

  return records;
}
