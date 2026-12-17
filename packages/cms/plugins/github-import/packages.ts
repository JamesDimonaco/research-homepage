import { baseId, repoKey, type ExistingTool } from "./github";

export type Packages = { pypiPackage?: string; biocondaPackage?: string };

/** The parts of https://pypi.org/pypi/<name>/json that the match reads. */
export type PypiProject = {
  info?: {
    name?: string;
    home_page?: string | null;
    project_urls?: Record<string, string> | null;
  };
};

const PYPI = "https://pypi.org/pypi";
// Anaconda's API blocks browser requests, so the recipe comes from GitHub.
const RECIPES = "https://raw.githubusercontent.com/bioconda/bioconda-recipes/master/recipes";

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

/** The recipe's name, if one of its link keys points at the repo. */
export function biocondaPackageFor(
  recipeName: string,
  metaYaml: string,
  githubLink: string,
): string | undefined {
  if (!isBiocondaName(recipeName)) return undefined;
  const key = repoKey(githubLink);
  for (const [, link] of metaYaml.matchAll(/^\s*(?:home|dev_url|doc_url|url):\s*["']?([^\s"']+)/gm)) {
    if (link && repoKey(link) === key) return recipeName;
  }
  return undefined;
}

async function fetchUnless404(url: string, source: string): Promise<Response | null> {
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${source} request failed (${res.status}).`);
  return res;
}

/** Looks for a PyPI package and a Bioconda recipe named after the repo. */
export async function fetchPackages(repo: { name: string; html_url: string }): Promise<Packages> {
  const recipeName = repo.name.toLowerCase();
  const [pypi, recipe] = await Promise.all([
    fetchUnless404(`${PYPI}/${encodeURIComponent(repo.name)}/json`, "PyPI"),
    fetchUnless404(`${RECIPES}/${encodeURIComponent(recipeName)}/meta.yaml`, "Bioconda"),
  ]);
  const pypiPackage = pypi && pypiPackageFor(await pypi.json(), repo.html_url);
  const biocondaPackage = recipe && biocondaPackageFor(recipeName, await recipe.text(), repo.html_url);
  return {
    ...(pypiPackage ? { pypiPackage } : {}),
    ...(biocondaPackage ? { biocondaPackage } : {}),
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
