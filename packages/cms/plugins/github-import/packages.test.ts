import { afterEach, describe, expect, it, vi } from "vitest";
import {
  biocondaPackageFor,
  fetchPackages,
  isBiocondaName,
  isPypiName,
  packagesToAdd,
  pypiPackageFor,
  type PypiProject,
} from "./packages";

const REPO = "https://github.com/NickJD/ORForise";

// Trimmed from https://pypi.org/pypi/ORForise/json
const pypi: PypiProject = {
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
  it("returns the PyPI name when the project links back to the repo", () => {
    expect(pypiPackageFor(pypi, REPO)).toBe("ORForise");
  });

  it("matches the repo link in another spelling", () => {
    expect(pypiPackageFor(pypi, "http://www.github.com/nickjd/orforise.git/")).toBe("ORForise");
  });

  it("reads the old home_page field too", () => {
    const old = { info: { name: "ORForise", home_page: REPO, project_urls: null } };
    expect(pypiPackageFor(old, REPO)).toBe("ORForise");
  });

  // A namesake package by someone else must never land on the researcher's Tool.
  it("rejects a project that links to another repo", () => {
    const namesake = {
      info: { name: "ORForise", project_urls: { Homepage: "https://github.com/someone/ORForise" } },
    };
    expect(pypiPackageFor(namesake, REPO)).toBeUndefined();
  });

  it("rejects a project with no links", () => {
    const bare = { info: { name: "ORForise", home_page: null, project_urls: null } };
    expect(pypiPackageFor(bare, REPO)).toBeUndefined();
  });

  it("rejects a name that is not a PyPI name", () => {
    const odd = { info: { ...pypi.info, name: "ORForise; rm -rf ~" } };
    expect(pypiPackageFor(odd, REPO)).toBeUndefined();
  });
});

describe("biocondaPackageFor", () => {
  it("returns the recipe name when the recipe links back to the repo", () => {
    expect(biocondaPackageFor("orforise", recipe, REPO)).toBe("orforise");
  });

  it("reads a quoted link", () => {
    expect(biocondaPackageFor("orforise", `about:\n  home: "${REPO}"\n`, REPO)).toBe("orforise");
  });

  it("rejects a recipe for another repo", () => {
    expect(
      biocondaPackageFor("orforise", recipe.replaceAll("NickJD", "someone"), REPO),
    ).toBeUndefined();
  });

  // A summary can mention any repo. Only the link keys say whose recipe it is.
  it("ignores the repo when only the summary names it", () => {
    const fork = `about:\n  home: https://github.com/someone/x\n  summary: 'Fork of ${REPO}'\n`;
    expect(biocondaPackageFor("x", fork, REPO)).toBeUndefined();
  });

  it("rejects a name that is not a Bioconda name", () => {
    expect(biocondaPackageFor("ORForise", recipe, REPO)).toBeUndefined();
  });
});

describe("fetchPackages", () => {
  afterEach(() => vi.unstubAllGlobals());

  const PYPI_URL = "https://pypi.org/pypi/ORForise/json";
  const RECIPE_URL =
    "https://raw.githubusercontent.com/bioconda/bioconda-recipes/master/recipes/orforise/meta.yaml";

  function stubFetch(responses: Record<string, { status: number; body: string }>) {
    const fetchMock = vi.fn(async (url: string) => {
      const r = responses[url];
      return new Response(r?.body ?? "", { status: r?.status ?? 404 });
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  const repo = { name: "ORForise", html_url: REPO };

  it("looks up the repo name on PyPI and in Bioconda", async () => {
    const fetchMock = stubFetch({
      [PYPI_URL]: { status: 200, body: JSON.stringify(pypi) },
      [RECIPE_URL]: { status: 200, body: recipe },
    });

    expect(await fetchPackages(repo)).toEqual({
      pypiPackage: "ORForise",
      biocondaPackage: "orforise",
    });
    expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual([PYPI_URL, RECIPE_URL]);
  });

  it("returns nothing when neither has the package", async () => {
    stubFetch({});
    expect(await fetchPackages(repo)).toEqual({});
  });

  it("keeps the one that exists", async () => {
    stubFetch({ [PYPI_URL]: { status: 200, body: JSON.stringify(pypi) } });
    expect(await fetchPackages(repo)).toEqual({ pypiPackage: "ORForise" });
  });

  // A failed lookup is not the same as no package, so the importer can say so.
  it.each([
    [PYPI_URL, /PyPI/],
    [RECIPE_URL, /Bioconda/],
  ])("throws when %s fails", async (url, message) => {
    stubFetch({ [url]: { status: 503, body: "" } });
    await expect(fetchPackages(repo)).rejects.toThrow(message);
  });
});

describe("packagesToAdd", () => {
  const found = { pypiPackage: "ORForise", biocondaPackage: "orforise" };

  it("adds both to a Tool that has neither", () => {
    expect(packagesToAdd(found, [{ _id: "tool-1" }], "tool-1")).toEqual(found);
  });

  it("treats null fields as unset", () => {
    const tool = { _id: "tool-1", pypiPackage: null, biocondaPackage: null };
    expect(packagesToAdd(found, [tool], "tool-1")).toEqual(found);
  });

  it("never replaces a name on the published Tool", () => {
    const tool = { _id: "tool-1", pypiPackage: "Other" };
    expect(packagesToAdd(found, [tool], "tool-1")).toEqual({ biocondaPackage: "orforise" });
  });

  it("never replaces a name on the draft", () => {
    const tools = [{ _id: "tool-1" }, { _id: "drafts.tool-1", biocondaPackage: "other" }];
    expect(packagesToAdd(found, tools, "tool-1")).toEqual({ pypiPackage: "ORForise" });
  });

  it("ignores other Tools", () => {
    const tools = [{ _id: "tool-1" }, { _id: "tool-2", pypiPackage: "Other" }];
    expect(packagesToAdd(found, tools, "tool-1")).toEqual(found);
  });
});
