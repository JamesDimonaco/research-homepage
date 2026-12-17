import type { Packages } from "./packages";

export type GithubRepo = {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  fork: boolean;
};

/** Sanity returns unset fields as null. */
export type ExistingTool = {
  _id: string;
  githubLink?: string | null;
  pypiPackage?: string | null;
  biocondaPackage?: string | null;
};

/** `toolId` is the base id of the Tool already on the site for this repo. */
export type RepoRow = GithubRepo & { toolId?: string };

export type ToolDraft = Packages & {
  _id: string;
  _type: "tool";
  name: string;
  description?: string;
  githubLink: string;
};

const PAGE_SIZE = 100;

export const GITHUB_REPO = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i;

/** Accepts `NickJD`, `@NickJD` or a github.com URL. Null when it is none of those. */
export function parseGithubUsername(input: string): string | null {
  const name = input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/^@/, "")
    .split("/")[0];
  return name && /^[a-z\d][a-z\d-]{0,38}$/i.test(name) ? name : null;
}

/** Reduces a repo link to one spelling, so the same repo always compares equal. */
export function normaliseGithubLink(link: string): string {
  return link
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "")
    .replace(/\.git$/, "");
}

/** "owner/repo" for any link into a GitHub repo, so subpaths still match. */
export function repoKey(link: string): string {
  const match = link.trim().match(GITHUB_REPO);
  return match ? `${match[1]}/${match[2]}`.toLowerCase() : normaliseGithubLink(link);
}

/** The repo id outlives a rename, so the document id is built from it. */
export const toolDocumentId = (repo: GithubRepo) => `github-${repo.id}`;

/** The published id behind a draft or a Content Release copy. */
export const baseId = (id: string) => id.replace(/^(?:drafts|versions\.[^.]+)\./, "");

/** The import writes drafts only, which needs a published or draft copy. */
export const isReleaseCopy = (id: string) => id.startsWith("versions.");

/**
 * A repo is on the site when a Tool has its link, or when an earlier import of
 * it exists (draft or published) under its document id.
 */
export function flagExisting(repos: GithubRepo[], tools: ExistingTool[]): RepoRow[] {
  return repos.map((r) => {
    const key = repoKey(r.html_url);
    const tool =
      tools.find((t) => baseId(t._id) === toolDocumentId(r)) ??
      tools.find((t) => t.githubLink && repoKey(t.githubLink) === key);
    return tool ? { ...r, toolId: baseId(tool._id) } : { ...r };
  });
}

export function visibleRepos<T extends GithubRepo>(
  repos: T[],
  showForks: boolean,
): T[] {
  return showForks ? repos : repos.filter((r) => !r.fork);
}

export function repoToTool(
  repo: GithubRepo,
  typedDescription: string,
  packages: Packages,
): ToolDraft {
  const description = repo.description?.trim() || typedDescription.trim();
  return {
    _id: `drafts.${toolDocumentId(repo)}`,
    _type: "tool",
    name: repo.name,
    ...(description ? { description } : {}),
    githubLink: repo.html_url,
    ...packages,
  };
}

export async function fetchUserRepos(username: string): Promise<GithubRepo[]> {
  const repos: GithubRepo[] = [];
  for (let page = 1; ; page += 1) {
    const res = await fetch(
      `https://api.github.com/users/${username}/repos?per_page=${PAGE_SIZE}&type=owner&sort=updated&page=${page}`,
    );
    if (res.status === 404) {
      throw new Error(`No GitHub user called "${username}".`);
    }
    if (res.status === 403 || res.status === 429) {
      throw new Error(
        "GitHub's rate limit is reached (60 requests an hour). Try again later.",
      );
    }
    if (!res.ok) {
      throw new Error(`GitHub request failed (${res.status}).`);
    }
    const batch = (await res.json()) as GithubRepo[];
    for (const { id, name, description, html_url, fork } of batch) {
      repos.push({ id, name, description, html_url, fork });
    }
    if (batch.length < PAGE_SIZE) return repos;
  }
}
