import { afterEach, describe, expect, it, vi } from "vitest";
import {
  baseId,
  fetchUserRepos,
  flagExisting,
  normaliseGithubLink,
  parseGithubUsername,
  repoToTool,
  visibleRepos,
  type GithubRepo,
} from "./github";

function repo(overrides: Partial<GithubRepo> = {}): GithubRepo {
  return {
    id: 101,
    name: "StORF-Reporter",
    description: "Finds missed genes",
    html_url: "https://github.com/NickJD/StORF-Reporter",
    fork: false,
    ...overrides,
  };
}

describe("parseGithubUsername", () => {
  it.each([
    ["NickJD", "NickJD"],
    ["  @NickJD ", "NickJD"],
    ["https://github.com/NickJD", "NickJD"],
    ["http://www.github.com/NickJD/", "NickJD"],
    ["github.com/NickJD/StORF-Reporter", "NickJD"],
  ])("reads %s as %s", (input, expected) => {
    expect(parseGithubUsername(input)).toBe(expected);
  });

  // A wrong guess here would list a stranger's repos under the researcher's name.
  it.each(["", "   ", "@", "not a user", "https://gitlab.com/NickJD", "-nick"])(
    "rejects %j",
    (input) => {
      expect(parseGithubUsername(input)).toBeNull();
    },
  );
});

describe("normaliseGithubLink", () => {
  it.each([
    "https://github.com/NickJD/StORF-Reporter",
    "http://github.com/NickJD/StORF-Reporter",
    "https://www.github.com/NickJD/StORF-Reporter",
    "https://github.com/nickjd/storf-reporter",
    "https://github.com/NickJD/StORF-Reporter/",
    "https://github.com/NickJD/StORF-Reporter.git",
    "  https://github.com/NickJD/StORF-Reporter.git/ ",
  ])("treats %j as the same repo", (link) => {
    expect(normaliseGithubLink(link)).toBe("github.com/nickjd/storf-reporter");
  });

  it("keeps different repos apart", () => {
    expect(normaliseGithubLink("https://github.com/NickJD/StORF")).not.toBe(
      normaliseGithubLink("https://github.com/NickJD/StORF-Reporter"),
    );
  });

  it("only strips .git at the end", () => {
    expect(normaliseGithubLink("https://github.com/NickJD/x.github.io")).toBe(
      "github.com/nickjd/x.github.io",
    );
  });
});

describe("flagExisting", () => {
  it("finds the Tool whose link is the repo in another spelling", () => {
    const rows = flagExisting(
      [repo(), repo({ id: 102, html_url: "https://github.com/NickJD/PyORFs" })],
      [{ _id: "tool-a", githubLink: "http://www.github.com/nickjd/storf-reporter.git/" }],
    );
    expect(rows.map((r) => r.toolId)).toEqual(["tool-a", undefined]);
  });

  it("finds the Tool whose link points inside the repo", () => {
    const tool = { _id: "tool-a", githubLink: "https://github.com/NickJD/StORF-Reporter/tree/main" };
    expect(flagExisting([repo()], [tool])[0]?.toolId).toBe("tool-a");
  });

  // Otherwise the import would offer a second Tool for the same repo.
  it("finds a Tool that exists only in a Content Release", () => {
    expect(flagExisting([repo()], [{ _id: "versions.rABC.github-101" }])[0]?.toolId).toBe(
      "github-101",
    );
  });

  it("finds nothing when no Tool has a link", () => {
    expect(flagExisting([repo()], [{ _id: "tool-a", githubLink: null }])[0]?.toolId).toBeUndefined();
  });

  // A renamed repo keeps its id but changes its link. Without this, a second
  // import would put a bare draft on top of the published Tool.
  it("finds a renamed repo whose earlier import is published", () => {
    const renamed = repo({ html_url: "https://github.com/NickJD/NewName" });
    expect(flagExisting([renamed], [{ _id: "github-101" }])[0]?.toolId).toBe("github-101");
  });

  // Package names are patched onto this id, so it must never carry "drafts.".
  it("gives the base id of an earlier import that is still a draft", () => {
    const renamed = repo({ html_url: "https://github.com/NickJD/NewName" });
    expect(flagExisting([renamed], [{ _id: "drafts.github-101" }])[0]?.toolId).toBe(
      "github-101",
    );
  });
});

describe("baseId", () => {
  it.each([
    ["tool-1", "tool-1"],
    ["drafts.tool-1", "tool-1"],
    ["versions.rABC.tool-1", "tool-1"],
  ])("reads %s as %s", (id, base) => {
    expect(baseId(id)).toBe(base);
  });
});

describe("visibleRepos", () => {
  const rows = [repo(), repo({ id: 102, fork: true })];

  it("hides forks by default", () => {
    expect(visibleRepos(rows, false).map((r) => r.id)).toEqual([101]);
  });

  it("shows forks when asked", () => {
    expect(visibleRepos(rows, true).map((r) => r.id)).toEqual([101, 102]);
  });
});

describe("repoToTool", () => {
  it("maps a repo to a draft tool with a stable id", () => {
    expect(repoToTool(repo(), "", {})).toEqual({
      _id: "drafts.github-101",
      _type: "tool",
      name: "StORF-Reporter",
      description: "Finds missed genes",
      githubLink: "https://github.com/NickJD/StORF-Reporter",
    });
  });

  it("omits description when the repo has none and none was typed", () => {
    expect(repoToTool(repo({ description: null }), "  ", {})).not.toHaveProperty(
      "description",
    );
  });

  it("uses the typed description when the repo has none", () => {
    expect(
      repoToTool(repo({ description: null }), " Gene finder ", {}).description,
    ).toBe("Gene finder");
  });

  it("adds the package names it is given", () => {
    const packages = { pypiPackage: "StORF-Reporter", biocondaPackage: "storf-reporter" };
    expect(repoToTool(repo(), "", packages)).toMatchObject(packages);
  });
});

describe("fetchUserRepos", () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubFetch(...responses: Array<{ status: number; body: unknown }>) {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>();
    for (const r of responses) {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify(r.body), { status: r.status }),
      );
    }
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  // Without paging, a researcher with over 100 repos silently loses the rest.
  it("follows pages until one comes back short", async () => {
    const full = Array.from({ length: 100 }, (_, i) => repo({ id: i }));
    const fetchMock = stubFetch(
      { status: 200, body: full },
      { status: 200, body: [repo({ id: 500 })] },
    );

    const repos = await fetchUserRepos("NickJD");

    expect(repos).toHaveLength(101);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://api.github.com/users/NickJD/repos?per_page=100&type=owner&sort=updated&page=1",
      "https://api.github.com/users/NickJD/repos?per_page=100&type=owner&sort=updated&page=2",
    ]);
  });

  it("keeps only the fields the tool uses", async () => {
    stubFetch({ status: 200, body: [{ ...repo(), stargazers_count: 9 }] });
    expect(await fetchUserRepos("NickJD")).toEqual([repo()]);
  });

  it("says when the user does not exist", async () => {
    stubFetch({ status: 404, body: { message: "Not Found" } });
    await expect(fetchUserRepos("nope")).rejects.toThrow(
      'No GitHub user called "nope".',
    );
  });

  it.each([403, 429])("says when GitHub rate limits (%i)", async (status) => {
    stubFetch({ status, body: { message: "rate limit" } });
    await expect(fetchUserRepos("NickJD")).rejects.toThrow(/rate limit/i);
  });
});
