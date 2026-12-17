import { afterEach, describe, expect, it, vi } from "vitest";
import {
  biocondaPackageFor,
  declaredNames,
  fetchAllPackages,
  fetchPackages,
  isBiocondaName,
  isPypiName,
  packagesToAdd,
  mapWithLimit,
  pypiPackageFor,
  type PypiProject,
} from "./packages";

const REPO = "https://github.com/NickJD/ORForise";

// Trimmed from https://pypi.org/pypi/ORForise/json
const owned = { organization: null, roles: [{ role: "Owner", user: "NickJD" }] };

const pypi: PypiProject = {
  ownership: owned,
  info: {
    name: "ORForise",
    home_page: null,
    project_urls: {
      "Bug Tracker": "https://github.com/NickJD/ORForise/issues",
      Homepage: "https://github.com/NickJD/ORForise",
    },
  },
};

// Trimmed from bioconda-recipes/recipes/orforise/meta.yaml
const recipe = `{% set name = "ORForise" %}
package:
  name: {{ name|lower }}
source:
  url: https://pypi.org/packages/source/{{ name[0] }}/{{ name }}/orforise-{{ version }}.tar.gz
about:
  home: https://github.com/NickJD/ORForise
  summary: 'ORForise - A platform for analysing and comparing genome annotations'
  doc_url: https://github.com/NickJD/ORForise
  dev_url: https://github.com/NickJD/ORForise

extra:
  recipe-maintainers:
    - NickJD
`;

// Trimmed from NickJD/PhenGO/setup.cfg. Its url has a typo: the repo was
// never called PhenoGO, so PyPI's links 404.
const PHENGO = "https://github.com/NickJD/PhenGO";
const phengoCfg = `[metadata]
name = PhenGO
url = https://github.com/NickJD/PhenoGO
`;
const phengoPypi: PypiProject = {
  ownership: owned,
  info: {
    name: "PhenGO",
    home_page: "https://github.com/NickJD/PhenoGO",
    project_urls: { Homepage: "https://github.com/NickJD/PhenoGO" },
  },
};

// Trimmed from NickJD/ORForise/pyproject.toml
const pyproject = `[build-system]
requires = ["setuptools>=61.0"]

[project]
name = "ORForise"
version = "1.6.6"
`;

describe("isPypiName", () => {
  it.each(["ORForise", "StORF-Reporter", "zope.interface", "a", "py_lib2"])(
    "accepts %s",
    (name) => {
      expect(isPypiName(name)).toBe(true);
    },
  );

  // The card prints the name into a command that visitors paste into a shell.
  it.each(["", "a b", "-x", "x-", "x; rm -rf ~", "$(id)", "x\nrm"])("rejects %j", (name) => {
    expect(isPypiName(name)).toBe(false);
  });
});

describe("isBiocondaName", () => {
  it.each(["orforise", "r-base", "bioconductor-deseq2", "perl-text-csv_xs"])(
    "accepts %s",
    (name) => {
      expect(isBiocondaName(name)).toBe(true);
    },
  );

  it.each(["", "ORForise", "a b", "x && curl", "x;id", "x$(id)", "-x", "x\nrm"])("rejects %j", (name) => {
    expect(isBiocondaName(name)).toBe(false);
  });
});

describe("pypiPackageFor", () => {
  it("returns the PyPI name when the project links to the repo", () => {
    expect(pypiPackageFor(pypi, REPO)).toBe("ORForise");
  });

  it("matches the repo link in another spelling", () => {
    expect(pypiPackageFor(pypi, "http://www.github.com/nickjd/orforise.git/")).toBe("ORForise");
  });

  it("reads the old home_page field too", () => {
    const old = { ownership: owned, info: { name: "ORForise", home_page: REPO, project_urls: null } };
    expect(pypiPackageFor(old, REPO)).toBe("ORForise");
  });

  // A mistyped or renamed repo link still shows the researcher published it.
  it("accepts a link to another repo by the same owner", () => {
    expect(pypiPackageFor(phengoPypi, PHENGO)).toBe("PhenGO");
  });

  // A namesake package by someone else must never land on the researcher's Tool.
  it("rejects a project that links to another owner", () => {
    const namesake = {
      ownership: owned,
      info: { name: "ORForise", project_urls: { Homepage: "https://github.com/someone/ORForise" } },
    };
    expect(pypiPackageFor(namesake, REPO)).toBeUndefined();
  });

  it("rejects a project with no links", () => {
    const bare = { ownership: owned, info: { name: "ORForise", home_page: null, project_urls: null } };
    expect(pypiPackageFor(bare, REPO)).toBeUndefined();
  });

  // Links are free text, so a squatter can copy them. The PyPI account that
  // owns the package is the one thing a squatter cannot copy.
  it("rejects a project the GitHub owner does not own on PyPI", () => {
    const squatted = { ...pypi, ownership: { organization: null, roles: [{ role: "Owner", user: "someone" }] } };
    expect(pypiPackageFor(squatted, REPO)).toBeUndefined();
  });

  it("rejects a project with no ownership data", () => {
    expect(pypiPackageFor({ info: pypi.info }, REPO)).toBeUndefined();
  });

  it("accepts any role, and the owner in any case", () => {
    const maintained = { ...pypi, ownership: { organization: null, roles: [{ role: "Maintainer", user: "nickjd" }] } };
    expect(pypiPackageFor(maintained, REPO)).toBe("ORForise");
  });

  it("accepts a PyPI organisation named like the GitHub owner", () => {
    const lab = {
      ownership: { organization: "theamrlabQUB", roles: [{ role: "Owner", user: "someone" }] },
      info: { name: "permeate", project_urls: { Homepage: "https://github.com/theamrlabQUB/permeate" } },
    };
    expect(pypiPackageFor(lab, "https://github.com/theamrlabQUB/permeate")).toBe("permeate");
  });

  it("rejects a name that is not a PyPI name", () => {
    const odd = { ...pypi, info: { ...pypi.info, name: "ORForise; rm -rf ~" } };
    expect(pypiPackageFor(odd, REPO)).toBeUndefined();
  });
});

describe("biocondaPackageFor", () => {
  it("returns the recipe name when the recipe links back to the repo", () => {
    expect(biocondaPackageFor("orforise", recipe, REPO)).toBe("orforise");
  });

  it("reads a quoted link", () => {
    const quoted = recipe.replace(`home: ${REPO}`, `home: "${REPO}"`).replace(/ *(doc|dev)_url:.*\n/g, "");
    expect(biocondaPackageFor("orforise", quoted, REPO)).toBe("orforise");
  });

  // Anyone can propose a recipe that links to a repo. The repo's owner
  // maintaining it shows the researcher stands behind it.
  it("rejects a recipe the repo owner does not maintain", () => {
    const other = recipe.replace("    - NickJD", "    - someone");
    expect(biocondaPackageFor("orforise", other, REPO)).toBeUndefined();
  });

  it("reads a quoted maintainer", () => {
    expect(biocondaPackageFor("orforise", recipe.replace("    - NickJD", "    - 'NickJD'"), REPO)).toBe(
      "orforise",
    );
  });

  it("finds the owner among several maintainers, in any case", () => {
    const several = recipe.replace("    - NickJD", "    - someone\n    - nickjd");
    expect(biocondaPackageFor("orforise", several, REPO)).toBe("orforise");
  });

  it("rejects a recipe that links to another owner", () => {
    const other = recipe.replaceAll("github.com/NickJD", "github.com/someone");
    expect(biocondaPackageFor("orforise", other, REPO)).toBeUndefined();
  });

  it("accepts a link to another repo by the same owner", () => {
    expect(biocondaPackageFor("orforise", recipe, "https://github.com/NickJD/orforise-src")).toBe(
      "orforise",
    );
  });

  // A summary can mention any repo. Only the link keys say whose recipe it is.
  it("ignores the repo when only the summary names it", () => {
    const fork = `about:\n  home: https://github.com/someone/x\n  summary: 'Fork of ${REPO}'\nextra:\n  recipe-maintainers:\n    - NickJD\n`;
    expect(biocondaPackageFor("x", fork, REPO)).toBeUndefined();
  });

  it("rejects a name that is not a Bioconda name", () => {
    expect(biocondaPackageFor("ORForise", recipe, REPO)).toBeUndefined();
  });
});

describe("declaredNames", () => {
  it.each([
    ["pyproject.toml", pyproject, "ORForise"],
    ["pyproject.toml", '[tool.poetry]\nname = "x-tool"\n', "x-tool"],
    ["setup.cfg", phengoCfg, "PhenGO"],
    ["setup.py", "setup(\n    name='PyamilySeq',\n    version='1.6.2',\n)", "PyamilySeq"],
  ])("reads the name from %s", (file, text, name) => {
    expect(declaredNames(file, text)).toEqual([name]);
  });

  it("reads a header and a name with comments after them", () => {
    const text = '[project]  # PEP 621\nname = "ORForise"  # on PyPI\n';
    expect(declaredNames("pyproject.toml", text)).toEqual(["ORForise"]);
  });

  // An extension module's name is not the package's name.
  it("reads only the name in setup.py's setup() call", () => {
    const text = 'ext = Extension(name="pkg.fast")\nsetup(\n    name="ORForise",\n    ext_modules=[Extension(name="pkg.slow")],\n)\n';
    expect(declaredNames("setup.py", text)).toEqual(["ORForise"]);
  });

  it("reads setup()'s own name when a nested call comes first", () => {
    const text =
      'setup(ext_modules=[Extension(name="helper.native", sources=["x.c"])], name="real-tool")\n';
    expect(declaredNames("setup.py", text)).toEqual(["real-tool"]);
  });

  it("skips a comment with an apostrophe in setup()", () => {
    const text = 'setup(\n    # don\'t pin numpy\n    name="ORForise",\n)\n';
    expect(declaredNames("setup.py", text)).toEqual(["ORForise"]);
  });

    // Only the package's own name is sent to PyPI, never an author or an index.
  it("ignores names outside the package's own section", () => {
    const text = `[project]\nname = "ORForise"\n\n[[project.authors]]\nname = "Nicholas"\n\n[[tool.uv.index]]\nname = "pytorch"\n`;
    expect(declaredNames("pyproject.toml", text)).toEqual(["ORForise"]);
  });

  it.each([
    ["setup.cfg", '[metadata]\nname = "a b"'],
    ["setup.cfg", "[metadata]\nname = x;rm"],
    ["setup.cfg", "[metadata]\nname = -x"],
    ["setup.cfg", "[options.entry_points]\nname = x"],
    ["pyproject.toml", "# installs ORForise"],
    ["pyproject.toml", '[project]\ndescription = "name = x"'],
    ["setup.py", "setup(\n    name=NAME,\n)"],
  ])("reads no name from %s %j", (file, text) => {
    expect(declaredNames(file, text)).toEqual([]);
  });
});

describe("fetchPackages", () => {
  afterEach(() => vi.unstubAllGlobals());

  const PYPI_URL = "https://pypi.org/pypi/ORForise/json";
  const RECIPE_URL =
    "https://raw.githubusercontent.com/bioconda/bioconda-recipes/master/recipes/orforise/meta.yaml";
  const RAW = "https://raw.githubusercontent.com";
  const REPO_FILE = `${RAW}/NickJD/ORForise/HEAD/`;

  function stubFetch(responses: Record<string, { status: number; body: string } | Error>) {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      const r = responses[url];
      if (r instanceof Error) throw r;
      return new Response(r?.body ?? "", { status: r?.status ?? 404 });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  const ok = (body: string) => ({ status: 200, body });
  const repo = { name: "ORForise", html_url: REPO };
  const all = {
    [PYPI_URL]: ok(JSON.stringify(pypi)),
    [`${REPO_FILE}pyproject.toml`]: ok(pyproject),
    [RECIPE_URL]: ok(recipe),
  };

  it("finds both when the repo backs them", async () => {
    stubFetch(all);
    expect(await fetchPackages(repo)).toEqual({
      packages: { pypiPackage: "ORForise", biocondaPackage: "orforise" },
      failed: false,
    });
  });

  it("finds PhenGO, whose PyPI links point at a mistyped repo name", async () => {
    stubFetch({
      [`${RAW}/NickJD/PhenGO/HEAD/setup.cfg`]: ok(phengoCfg),
      "https://pypi.org/pypi/PhenGO/json": ok(JSON.stringify(phengoPypi)),
    });
    expect(await fetchPackages({ name: "PhenGO", html_url: PHENGO })).toEqual({
      packages: { pypiPackage: "PhenGO" },
      failed: false,
    });
  });

  // Repo and package names often differ, so the repo's own file says what to look up.
  it("looks packages up by the name the repo declares", async () => {
    stubFetch({
      [`${RAW}/NickJD/orforise-src/HEAD/pyproject.toml`]: ok(pyproject),
      [PYPI_URL]: ok(JSON.stringify(pypi)),
      [RECIPE_URL]: ok(recipe),
    });
    expect(
      await fetchPackages({ name: "orforise-src", html_url: "https://github.com/NickJD/orforise-src" }),
    ).toEqual({
      packages: { pypiPackage: "ORForise", biocondaPackage: "orforise" },
      failed: false,
    });
  });

  // Anyone can publish a PyPI package that links to a repo. Only the
  // researcher can make their repo name it, so a stranger's package is never
  // offered as theirs.
  it("never looks up a PyPI name that the repo does not declare", async () => {
    const fetchMock = stubFetch({
      ...all,
      [`${REPO_FILE}pyproject.toml`]: ok('[project]\nname = "Other"\n'),
    });
    expect((await fetchPackages(repo)).packages).toEqual({ biocondaPackage: "orforise" });
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain(PYPI_URL);
  });

  it("does not ask PyPI about a repo with no packaging file", async () => {
    const fetchMock = stubFetch({});
    await fetchPackages(repo);
    expect(fetchMock.mock.calls.some(([url]) => url.startsWith("https://pypi.org"))).toBe(false);
  });

  it("still tries Bioconda under the repo name when the files declare three others", async () => {
    stubFetch({
      [`${REPO_FILE}pyproject.toml`]: ok('[project]\nname = "a"\n'),
      [`${REPO_FILE}setup.cfg`]: ok("[metadata]\nname = b\n"),
      [`${REPO_FILE}setup.py`]: ok("setup(name='c')\n"),
      [RECIPE_URL]: ok(recipe),
    });
    expect((await fetchPackages(repo)).packages).toEqual({ biocondaPackage: "orforise" });
  });

  it("asks PyPI about three declared names at most", async () => {
    const fetchMock = stubFetch({
      [`${REPO_FILE}pyproject.toml`]: ok('[project]\nname = "a"\n'),
      [`${REPO_FILE}setup.cfg`]: ok("[metadata]\nname = b\n"),
      [`${REPO_FILE}setup.py`]: ok("setup(name='c', ext_modules=[Extension(name='d')])\n"),
    });
    await fetchPackages(repo);
    const asked = fetchMock.mock.calls.filter(([url]) => url.startsWith("https://pypi.org"));
    expect(asked.length).toBeLessThanOrEqual(3);
  });

  it("reads setup.cfg when pyproject.toml has no name", async () => {
    stubFetch({
      ...all,
      [`${REPO_FILE}pyproject.toml`]: ok('[build-system]\nrequires = ["setuptools"]\n'),
      [`${REPO_FILE}setup.cfg`]: ok("[metadata]\nname = ORForise\n"),
    });
    expect((await fetchPackages(repo)).packages.pypiPackage).toBe("ORForise");
  });

  it("returns nothing when neither has the package", async () => {
    stubFetch({});
    expect(await fetchPackages(repo)).toEqual({ packages: {}, failed: false });
  });

  // A failed lookup is not the same as no package, so the importer can say so.
  // It must not throw away what the other source found.
  it.each([
    ["PyPI", PYPI_URL, { biocondaPackage: "orforise" }],
    ["Bioconda", RECIPE_URL, { pypiPackage: "ORForise" }],
    ["GitHub", `${REPO_FILE}pyproject.toml`, { biocondaPackage: "orforise" }],
  ])("keeps the other match when %s fails", async (_, url, kept) => {
    stubFetch({ ...all, [url]: { status: 503, body: "" } });
    expect(await fetchPackages(repo)).toEqual({ packages: kept, failed: true });
  });

  it("counts a timeout as a failure", async () => {
    stubFetch({ ...all, [PYPI_URL]: new DOMException("timed out", "TimeoutError") });
    expect(await fetchPackages(repo)).toEqual({
      packages: { biocondaPackage: "orforise" },
      failed: true,
    });
  });

  // Without a timeout, one stalled request leaves the importer spinning.
  it("gives every request a timeout", async () => {
    const fetchMock = stubFetch(all);
    await fetchPackages(repo);
    expect(fetchMock.mock.calls.length).toBeGreaterThan(0);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    }
  });
});

describe("mapWithLimit", () => {
  it("keeps order and never runs more than the limit at once", async () => {
    let running = 0;
    let most = 0;
    const out = await mapWithLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((r) => setTimeout(r, 8 - n));
      running -= 1;
      return n * 10;
    });
    expect(out).toEqual([10, 20, 30, 40, 50, 60, 70]);
    expect(most).toBe(3);
  });
});

describe("fetchAllPackages", () => {
  afterEach(() => vi.unstubAllGlobals());

  // A fork's package belongs to the repo it was forked from.
  it("never looks up a fork", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    const lookups = await fetchAllPackages([
      { name: "ORForise", html_url: REPO, fork: true },
    ]);
    expect(lookups).toEqual([{ packages: {}, failed: false }]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("packagesToAdd", () => {
  const found = { pypiPackage: "ORForise", biocondaPackage: "orforise" };
  const link = REPO;

  it("adds both to a Tool that has neither", () => {
    expect(packagesToAdd(found, [{ _id: "tool-1", githubLink: link }], "tool-1", link)).toEqual(found);
  });

  it("treats null fields as unset", () => {
    const tool = { _id: "tool-1", githubLink: link, pypiPackage: null, biocondaPackage: null };
    expect(packagesToAdd(found, [tool], "tool-1", link)).toEqual(found);
  });

  it("never replaces a name on the published Tool", () => {
    const tool = { _id: "tool-1", githubLink: link, pypiPackage: "Other" };
    expect(packagesToAdd(found, [tool], "tool-1", link)).toEqual({ biocondaPackage: "orforise" });
  });

  it("never replaces a name on the draft", () => {
    const tools = [{ _id: "tool-1", githubLink: link }, { _id: "drafts.tool-1", biocondaPackage: "other" }];
    expect(packagesToAdd(found, tools, "tool-1", link)).toEqual({ pypiPackage: "ORForise" });
  });

  // The import only ever writes the draft, which needs a published or draft copy.
  it("adds nothing to a Tool that exists only in a Content Release", () => {
    expect(packagesToAdd(found, [{ _id: "versions.rABC.tool-1", githubLink: link }], "tool-1", link)).toEqual({});
  });

  it("never replaces a name a release copy holds", () => {
    const tools = [{ _id: "tool-1", githubLink: link }, { _id: "versions.rABC.tool-1", pypiPackage: "Other" }];
    expect(packagesToAdd(found, tools, "tool-1", link)).toEqual({ biocondaPackage: "orforise" });
  });

  // An earlier import keeps its id after its link is edited to another repo.
  // This repo's packages must not land on that other repo's Tool.
  it("adds nothing when no writable copy links to the repo", () => {
    const tools = [{ _id: "github-101", githubLink: "https://github.com/NickJD/Other" }];
    expect(packagesToAdd(found, tools, "github-101", link)).toEqual({});
  });

  it("reads the link from the draft when the published Tool has none", () => {
    const tools = [{ _id: "tool-1" }, { _id: "drafts.tool-1", githubLink: `${link}/tree/main` }];
    expect(packagesToAdd(found, tools, "tool-1", link)).toEqual(found);
  });

  it("ignores other Tools", () => {
    const tools = [{ _id: "tool-1", githubLink: link }, { _id: "tool-2", pypiPackage: "Other" }];
    expect(packagesToAdd(found, tools, "tool-1", link)).toEqual(found);
  });
});
