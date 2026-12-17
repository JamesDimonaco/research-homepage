import { baseId, GITHUB_REPO, type ExistingTool } from "./github";

export type Packages = { pypiPackage?: string; biocondaPackage?: string };

/** `failed` is true when a source could not be checked, as opposed to having no package. */
export type Lookup = { packages: Packages; failed: boolean };

/** The parts of https://pypi.org/pypi/<name>/json that the match reads. */
export type PypiProject = {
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

// Tool cards print these names into install commands that visitors paste into
// a shell, so nothing outside a package name's characters may get through.
const PYPI_NAME = /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/i;
const BIOCONDA_NAME = /^[a-z0-9][a-z0-9._+-]*$/;

export const isPypiName = (name: string) => PYPI_NAME.test(name);
export const isBiocondaName = (name: string) => BIOCONDA_NAME.test(name);

const ownerOf = (link: string) => link.trim().match(GITHUB_REPO)?.[1]?.toLowerCase();

/**
 * The project's name, if it links to a repo of the same GitHub owner. Any repo
 * of theirs counts, because a link can carry a typo or an old repo name.
 */
export function pypiPackageFor(project: PypiProject, githubLink: string): string | undefined {
  const { name, home_page, project_urls } = project.info ?? {};
  const links = [home_page, ...Object.values(project_urls ?? {})];
  const owner = ownerOf(githubLink);
  return owner && name && isPypiName(name) && links.some((l) => l && ownerOf(l) === owner)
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
    ([, name]) => name?.toLowerCase() === owner,
  );
  const links = [...metaYaml.matchAll(/^\s*(?:home|dev_url|doc_url|url):\s*["']?([^\s"']+)/gm)];
  return maintained && links.some(([, link]) => link && ownerOf(link) === owner)
    ? recipeName
    : undefined;
}

/** Package names that a pyproject.toml, setup.cfg or setup.py declares. */
export function declaredNames(text: string): string[] {
  return [...text.matchAll(/^\s*name\s*=\s*["']?([^\s"',]+)["']?\s*,?\s*$/gm)]
    .map(([, name]) => name ?? "")
    .filter(isPypiName);
}

/** Case-insensitive, first spelling wins, at most three to keep lookups few. */
function uniqueNames(names: string[]): string[] {
  const seen = new Map<string, string>();
  for (const name of names) if (!seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  return [...seen.values()].slice(0, 3);
}

async function fetchText(url: string, source: string): Promise<string | null> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${source} request failed (${res.status}).`);
  return res.text();
}

// Anyone can publish a PyPI package that links to a repo, so PyPI is only
// asked about names the researcher's own repo declares.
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
  const declared = uniqueNames(
    files.flatMap((f) => (f.status === "fulfilled" && f.value ? declaredNames(f.value) : [])),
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

/** The names found that neither copy of the Tool has yet. Never replaces one. */
export function packagesToAdd(found: Packages, tools: ExistingTool[], toolId: string): Packages {
  const copies = tools.filter((t) => baseId(t._id) === toolId);
  return {
    ...(found.pypiPackage && !copies.some((t) => t.pypiPackage)
      ? { pypiPackage: found.pypiPackage }
      : {}),
    ...(found.biocondaPackage && !copies.some((t) => t.biocondaPackage)
      ? { biocondaPackage: found.biocondaPackage }
      : {}),
  };
}
