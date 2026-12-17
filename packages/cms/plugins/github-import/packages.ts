import { baseId, GITHUB_REPO, repoKey, type ExistingTool } from "./github";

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

/** The project's name, if it links back to the repo. A namesake does not. */
export function pypiPackageFor(project: PypiProject, githubLink: string): string | undefined {
  const { name, home_page, project_urls } = project.info ?? {};
  const links = [home_page, ...Object.values(project_urls ?? {})];
  const key = repoKey(githubLink);
  return name && isPypiName(name) && links.some((l) => l && repoKey(l) === key)
    ? name
    : undefined;
}

/**
 * The recipe's name, if one of its link keys points at the repo and the repo's
 * owner is among its maintainers.
 */
export function biocondaPackageFor(
  recipeName: string,
  metaYaml: string,
  githubLink: string,
): string | undefined {
  const owner = githubLink.trim().match(GITHUB_REPO)?.[1]?.toLowerCase();
  if (!owner || !isBiocondaName(recipeName)) return undefined;
  const maintainers = metaYaml.match(/^\s*recipe-maintainers:\s*\n((?:\s*-\s*\S+[ \t]*\n?)+)/m)?.[1] ?? "";
  const maintained = [...maintainers.matchAll(/-\s*(\S+)/g)].some(
    ([, name]) => name?.toLowerCase() === owner,
  );
  const key = repoKey(githubLink);
  const links = [...metaYaml.matchAll(/^\s*(?:home|dev_url|doc_url|url):\s*["']?([^\s"']+)/gm)];
  return maintained && links.some(([, link]) => link && repoKey(link) === key)
    ? recipeName
    : undefined;
}

// PEP 503: case and runs of "-", "_" and "." do not tell names apart.
const pep503 = (name: string) => name.toLowerCase().replace(/[-_.]+/g, "-");

/** True when a pyproject.toml, setup.cfg or setup.py gives the package this name. */
export function declaresName(text: string, name: string): boolean {
  return [...text.matchAll(/^\s*name\s*=\s*["']?([\w.-]+)["']?\s*,?\s*$/gm)].some(
    ([, declared]) => declared && pep503(declared) === pep503(name),
  );
}

async function fetchText(url: string, source: string): Promise<string | null> {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${source} request failed (${res.status}).`);
  return res.text();
}

// Anyone can publish a PyPI package that links to a repo, but only the
// researcher can make their repo's packaging file name it.
async function findPypiPackage(repo: { name: string; html_url: string }) {
  const json = await fetchText(`${PYPI}/${encodeURIComponent(repo.name)}/json`, "PyPI");
  const name = json ? pypiPackageFor(JSON.parse(json), repo.html_url) : undefined;
  const match = repo.html_url.trim().match(GITHUB_REPO);
  if (!name || !match) return undefined;
  for (const file of PACKAGING_FILES) {
    const text = await fetchText(`${RAW}/${match[1]}/${match[2]}/HEAD/${file}`, "GitHub");
    if (text && declaresName(text, name)) return name;
  }
  return undefined;
}

async function findBiocondaPackage(repo: { name: string; html_url: string }) {
  const recipeName = repo.name.toLowerCase();
  const recipe = await fetchText(`${RECIPES}/${encodeURIComponent(recipeName)}/meta.yaml`, "Bioconda");
  return recipe ? biocondaPackageFor(recipeName, recipe, repo.html_url) : undefined;
}

/** Looks for a PyPI package and a Bioconda recipe named after the repo. */
export async function fetchPackages(repo: { name: string; html_url: string }): Promise<Lookup> {
  const [pypi, bioconda] = await Promise.allSettled([
    findPypiPackage(repo),
    findBiocondaPackage(repo),
  ]);
  const pypiPackage = pypi.status === "fulfilled" ? pypi.value : undefined;
  const biocondaPackage = bioconda.status === "fulfilled" ? bioconda.value : undefined;
  return {
    packages: {
      ...(pypiPackage ? { pypiPackage } : {}),
      ...(biocondaPackage ? { biocondaPackage } : {}),
    },
    failed: pypi.status === "rejected" || bioconda.status === "rejected",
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
