import { baseId, GITHUB_REPO, isReleaseCopy, repoKey, type ExistingTool } from "./github";

export type Packages = { pypiPackage?: string; biocondaPackage?: string };

/** `failed` is true when a source could not be checked, as opposed to having no package. */
export type Lookup = { packages: Packages; failed: boolean };

/** The parts of https://pypi.org/pypi/<name>/json that the match reads. */
export type PypiProject = {
  ownership?: {
    organization?: string | null;
    roles?: { role?: string; user?: string }[] | null;
  } | null;
  info?: {
    name?: string;
    home_page?: string | null;
    project_urls?: Record<string, string> | null;
  };
};

const PYPI = "https://pypi.org/pypi";
const RAW = "https://raw.githubusercontent.com";
// Anaconda's API blocks browser requests, so the recipe comes from GitHub.
const RECIPES = `${RAW}/bioconda/bioconda-recipes/master/recipes`;
const PACKAGING_FILES = ["pyproject.toml", "setup.cfg", "setup.py"];
const TIMEOUT_MS = 10_000;
// Repos looked up at once, so a big account does not fire hundreds of requests.
const LOOKUP_CONCURRENCY = 6;
// The sections that hold the package's own name, per packaging file.
const NAME_SECTIONS: Record<string, string[]> = {
  "pyproject.toml": ["project", "tool.poetry"],
  "setup.cfg": ["metadata"],
};

// Tool cards print these names into install commands that visitors paste into
// a shell, so nothing outside a package name's characters may get through.
const PYPI_NAME = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/i;
const BIOCONDA_NAME = /^[a-z0-9][a-z0-9._+-]*$/;

export const isPypiName = (name: string) => PYPI_NAME.test(name);
export const isBiocondaName = (name: string) => BIOCONDA_NAME.test(name);

const ownerOf = (link: string) => link.trim().match(GITHUB_REPO)?.[1]?.toLowerCase();

/**
 * The project's name, if a PyPI account or organisation named like the GitHub
 * owner owns it, and it links to a repo of theirs. Any repo of theirs counts,
 * because a link can carry a typo or an old repo name. Links are free text
 * anyone can copy. A matching account is harder: a squatter must take the
 * researcher's name on PyPI first, which only works if they have no account.
 * A researcher whose PyPI name differs adds the name by hand.
 */
export function pypiPackageFor(project: PypiProject, githubLink: string): string | undefined {
  const { name, home_page, project_urls } = project.info ?? {};
  const links = [home_page, ...Object.values(project_urls ?? {})];
  const accounts = [
    project.ownership?.organization,
    ...(project.ownership?.roles ?? []).map((r) => r.user),
  ];
  const owner = ownerOf(githubLink);
  const owned = accounts.some((a) => a?.toLowerCase() === owner);
  return owner && owned && name && isPypiName(name) && links.some((l) => l && ownerOf(l) === owner)
    ? name
    : undefined;
}

/**
 * The recipe's name, if one of its link keys points at a repo of the same
 * owner and that owner is among its maintainers.
 */
export function biocondaPackageFor(
  recipeName: string,
  metaYaml: string,
  githubLink: string,
): string | undefined {
  const owner = ownerOf(githubLink);
  if (!owner || !isBiocondaName(recipeName)) return undefined;
  const maintainers = metaYaml.match(/^\s*recipe-maintainers:\s*\n((?:\s*-\s*\S+[ \t]*\n?)+)/m)?.[1] ?? "";
  const maintained = [...maintainers.matchAll(/-\s*(\S+)/g)].some(
    // YAML may quote the name.
    ([, name]) => name?.replace(/^["']|["']$/g, "").toLowerCase() === owner,
  );
  const links = [...metaYaml.matchAll(/^\s*(?:home|dev_url|doc_url|url):\s*["']?([^\s"']+)/gm)];
  return maintained && links.some(([, link]) => link && ownerOf(link) === owner)
    ? recipeName
    : undefined;
}

/**
 * The package names a packaging file declares, read only from the package's
 * own section, so an author or index name is never sent to PyPI.
 */
export function declaredNames(file: string, text: string): string[] {
  const names: string[] = [];
  if (file === "setup.py") {
    const name = setupName(text);
    if (name) names.push(name);
  } else {
    let section = "";
    for (const raw of text.split("\n")) {
      const line = raw.replace(/\s+[#;].*$/, "");
      const header = line.match(/^\s*\[\[?\s*([^\]]+?)\s*\]\]?\s*$/);
      if (header) {
        section = header[1] ?? "";
        continue;
      }
      const name = line.match(/^\s*name\s*=\s*["']?([^\s"',]+)["']?\s*$/)?.[1];
      if (name && NAME_SECTIONS[file]?.includes(section)) names.push(name);
    }
  }
  return names.filter(isPypiName);
}

/**
 * The quoted `name=` argument at the top level of the setup() call, so an
 * Extension's name inside it is skipped. name=NAME is a variable, so it is not
 * read.
 */
function setupName(text: string): string | undefined {
  const start = text.search(/\bsetup\s*\(/);
  if (start < 0) return undefined;
  let depth = 0;
  let quote = "";
  for (let i = text.indexOf("(", start); i < text.length; i++) {
    const c = text[i] ?? "";
    if (quote) {
      if (c === quote && text[i - 1] !== "\\") quote = "";
    } else if (c === "#") {
      // A comment runs to the end of the line, and may hold an apostrophe.
      const end = text.indexOf("\n", i);
      i = end < 0 ? text.length : end;
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if ("([{".includes(c)) {
      depth += 1;
    } else if (")]}".includes(c)) {
      depth -= 1;
      if (depth === 0) return undefined;
    } else if (depth === 1 && /[\s(,]/.test(text[i - 1] ?? "")) {
      const name = text.slice(i).match(/^name\s*=\s*["']([^"']+)["']/)?.[1];
      if (name) return name;
    }
  }
  return undefined;
}

/** Case-insensitive, first spelling wins. */
function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, string>();
  for (const name of names) if (!seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  return [...seen.values()];
}

async function fetchText(url: string, source: string): Promise<string | null> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${source} request failed (${res.status}).`);
  return res.text();
}

// Only names the researcher's own repo declares are looked up. pypiPackageFor
// then checks who owns the package.
async function findPypiPackage(names: string[], githubLink: string) {
  for (const name of names) {
    const json = await fetchText(`${PYPI}/${encodeURIComponent(name)}/json`, "PyPI");
    const found = json ? pypiPackageFor(JSON.parse(json), githubLink) : undefined;
    if (found) return found;
  }
  return undefined;
}

async function findBiocondaPackage(names: string[], githubLink: string) {
  for (const name of names) {
    const recipeName = name.toLowerCase();
    const url = `${RECIPES}/${encodeURIComponent(recipeName)}/meta.yaml`;
    const recipe = await fetchText(url, "Bioconda");
    const found = recipe ? biocondaPackageFor(recipeName, recipe, githubLink) : undefined;
    if (found) return found;
  }
  return undefined;
}

/**
 * Looks for the PyPI package and Bioconda recipe of a repo, under the names
 * its packaging files declare. Bioconda is also tried under the repo's name.
 */
export async function fetchPackages(repo: { name: string; html_url: string }): Promise<Lookup> {
  const match = repo.html_url.trim().match(GITHUB_REPO);
  if (!match) return { packages: {}, failed: false };

  const files = await Promise.allSettled(
    PACKAGING_FILES.map((file) => fetchText(`${RAW}/${match[1]}/${match[2]}/HEAD/${file}`, "GitHub")),
  );
  // One name per file at most, so PyPI is asked about three names at most.
  const declared = uniqueNames(
    files.flatMap((f, i) =>
      f.status === "fulfilled" && f.value ? declaredNames(PACKAGING_FILES[i] ?? "", f.value) : [],
    ),
  );
  const [pypi, bioconda] = await Promise.allSettled([
    findPypiPackage(declared, repo.html_url),
    findBiocondaPackage(uniqueNames([...declared, repo.name]), repo.html_url),
  ]);
  const pypiPackage = pypi.status === "fulfilled" ? pypi.value : undefined;
  const biocondaPackage = bioconda.status === "fulfilled" ? bioconda.value : undefined;
  return {
    packages: {
      ...(pypiPackage ? { pypiPackage } : {}),
      ...(biocondaPackage ? { biocondaPackage } : {}),
    },
    failed: [...files, pypi, bioconda].some((r) => r.status === "rejected"),
  };
}

/** Runs `fn` on every item, at most `limit` at a time, keeping their order. */
export async function mapWithLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Looks up every repo's packages, a few repos at a time. A fork's package
 * belongs to the repo it was forked from, so forks are not looked up.
 */
export function fetchAllPackages(
  repos: { name: string; html_url: string; fork: boolean }[],
): Promise<Lookup[]> {
  return mapWithLimit(repos, LOOKUP_CONCURRENCY, async (r) =>
    r.fork ? { packages: {}, failed: false } : fetchPackages(r),
  );
}

/**
 * The names found that no copy of the Tool has yet. Never replaces one.
 * Nothing unless a published or draft copy, which the import writes to,
 * still links to the repo the names were checked against.
 */
export function packagesToAdd(
  found: Packages,
  tools: ExistingTool[],
  toolId: string,
  githubLink: string,
): Packages {
  const copies = tools.filter((t) => baseId(t._id) === toolId);
  const key = repoKey(githubLink);
  const linked = copies.some(
    (t) => !isReleaseCopy(t._id) && t.githubLink && repoKey(t.githubLink) === key,
  );
  if (!linked) return {};
  return {
    ...(found.pypiPackage && !copies.some((t) => t.pypiPackage)
      ? { pypiPackage: found.pypiPackage }
      : {}),
    ...(found.biocondaPackage && !copies.some((t) => t.biocondaPackage)
      ? { biocondaPackage: found.biocondaPackage }
      : {}),
  };
}
