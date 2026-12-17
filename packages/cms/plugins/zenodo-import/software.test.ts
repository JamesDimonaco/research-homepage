import { describe, expect, it } from "vitest";
import {
  githubLinkFromRecord,
  mapSoftware,
  planSoftware,
  softwareToTool,
  type ExistingTool,
} from "./software";

// Trimmed from Nicholas's real InvestiGut record.
const investigut = {
  id: 17045289,
  doi: "10.5281/zenodo.17045289",
  conceptdoi: "10.5281/zenodo.14973403",
  conceptrecid: "14973403",
  metadata: {
    title: "InvestiGut",
    description: "<p>Finds proteins in <em>gut</em> metagenomes.</p>",
    resource_type: { type: "software" },
    related_identifiers: [
      {
        identifier: "https://github.com/Matt-Schmitz/InvestiGUT/tree/v1.1.3",
        relation: "isSupplementTo",
        scheme: "url",
      },
    ],
  },
};

describe("githubLinkFromRecord", () => {
  it("takes the repo from the GitHub release link, without the tag", () => {
    expect(githubLinkFromRecord(investigut)).toBe(
      "https://github.com/Matt-Schmitz/InvestiGUT",
    );
  });

  it("strips a .git suffix", () => {
    const record = {
      metadata: {
        related_identifiers: [
          { identifier: "https://github.com/a/b.git", relation: "isSupplementTo" },
        ],
      },
    };
    expect(githubLinkFromRecord(record)).toBe("https://github.com/a/b");
  });

  it("ignores GitHub links the record only cites", () => {
    const record = {
      metadata: {
        related_identifiers: [
          { identifier: "https://github.com/someone/else", relation: "references" },
        ],
      },
    };
    expect(githubLinkFromRecord(record)).toBeUndefined();
  });

  it("ignores non-GitHub supplements and records with none", () => {
    const record = {
      metadata: {
        related_identifiers: [
          { identifier: "https://gitlab.com/a/b", relation: "isSupplementTo" },
        ],
      },
    };
    expect(githubLinkFromRecord(record)).toBeUndefined();
    expect(githubLinkFromRecord({ metadata: {} })).toBeUndefined();
  });
});

describe("mapSoftware", () => {
  it("maps a record onto a Tool, citing the DOI for all versions", () => {
    expect(mapSoftware(investigut)).toEqual({
      recordId: "17045289",
      documentId: "zenodo-14973403",
      name: "InvestiGut",
      description: "Finds proteins in gut metagenomes.",
      doi: "10.5281/zenodo.14973403",
      versionDoi: "10.5281/zenodo.17045289",
      githubLink: "https://github.com/Matt-Schmitz/InvestiGUT",
      plan: { kind: "new" },
    });
  });

  // Zenodo's GitHub integration titles a release "owner/repo: tag".
  it("names a GitHub release record after its repo", () => {
    const release = { ...investigut, metadata: { ...investigut.metadata, title: "Matt-Schmitz/InvestiGUT: v1.1.3" } };
    expect(mapSoftware(release)?.name).toBe("InvestiGUT");
  });

  it("keeps a title with a colon that is not a release title", () => {
    const title = "Analysis code for: Milk permeate supplementation";
    const record = { ...investigut, metadata: { ...investigut.metadata, title } };
    expect(mapSoftware(record)?.name).toBe(title);
  });

  it("falls back to the version DOI when there is no concept DOI", () => {
    const mapped = mapSoftware({ ...investigut, conceptdoi: undefined });
    expect(mapped?.doi).toBe("10.5281/zenodo.17045289");
  });

  it("skips a record with no title or no DOI", () => {
    expect(
      mapSoftware({ ...investigut, metadata: { ...investigut.metadata, title: " " } }),
    ).toBeNull();
    expect(
      mapSoftware({ ...investigut, doi: undefined, conceptdoi: undefined }),
    ).toBeNull();
  });
});

describe("planSoftware", () => {
  const plan = (tools: ExistingTool[]) =>
    planSoftware([mapSoftware(investigut)!], tools)[0].plan;

  it("offers a new Tool when nothing on the site matches", () => {
    expect(
      plan([{ _id: "tool-1", name: "ORForise", githubLink: "https://github.com/NickJD/ORForise" }]),
    ).toEqual({ kind: "new" });
  });

  it("treats fields Sanity returns as null as unset", () => {
    expect(plan([{ _id: "tool-1", name: null, githubLink: null, doi: null }])).toEqual({
      kind: "new",
    });
  });

  it("adds the DOI to the Tool with the same GitHub repo", () => {
    expect(
      plan([
        { _id: "tool-1", name: "InvestiGut", githubLink: "https://www.github.com/matt-schmitz/investigut/" },
      ]),
    ).toEqual({ kind: "add-doi", toolId: "tool-1", toolName: "InvestiGut" });
  });

  it("matches a Tool whose link points inside the repo", () => {
    expect(
      plan([
        { _id: "tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT/tree/main" },
      ]),
    ).toEqual({ kind: "add-doi", toolId: "tool-1", toolName: "InvestiGut" });
  });

  it("adds a DOI to one Tool only once, from the first matching record", () => {
    const other = { ...investigut, id: 99, conceptrecid: "98", conceptdoi: "10.5281/zenodo.98" };
    const planned = planSoftware(
      [mapSoftware(investigut)!, mapSoftware(other)!],
      [{ _id: "tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT" }],
    );
    expect(planned.map((s) => s.plan.kind)).toEqual(["add-doi", "on-site"]);
  });

  // Either record may be the one to keep, so both stay selectable, and the
  // later one warns that it would make a second Tool for the repo.
  it("flags a second record for a repo that already has a new Tool planned", () => {
    const other = { ...investigut, id: 99, conceptrecid: "98", conceptdoi: "10.5281/zenodo.98" };
    const planned = planSoftware([mapSoftware(investigut)!, mapSoftware(other)!], []);
    expect(planned.map((s) => s.plan)).toEqual([
      { kind: "new" },
      { kind: "new", sameRepoAs: "InvestiGut" },
    ]);
  });

  // The DOI only ever goes on the draft, which needs a published or draft copy.
  it("adds nothing to a Tool that exists only in a Content Release", () => {
    expect(
      plan([
        { _id: "versions.rABC.tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT" },
      ]),
    ).toEqual({ kind: "on-site" });
  });

  // The DOI goes on the regular draft, so that copy must be the repo's Tool.
  it("adds nothing when only a release copy links to the repo", () => {
    expect(
      plan([
        { _id: "tool-1", name: "Other", githubLink: "https://github.com/NickJD/Other" },
        { _id: "versions.rABC.tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT" },
      ]),
    ).toEqual({ kind: "on-site" });
  });

  it("names the published Tool when only its draft was returned", () => {
    expect(
      plan([
        { _id: "drafts.tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT" },
      ]),
    ).toEqual({ kind: "add-doi", toolId: "tool-1", toolName: "InvestiGut" });
  });

  it("never replaces a DOI the matching Tool already has", () => {
    expect(
      plan([
        { _id: "tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT" },
        { _id: "drafts.tool-1", name: "InvestiGut", githubLink: "https://github.com/Matt-Schmitz/InvestiGUT", doi: "10.1/other" },
      ]),
    ).toEqual({ kind: "on-site" });
  });

  it("counts a Tool holding either DOI as on the site", () => {
    expect(plan([{ _id: "t", doi: "https://doi.org/10.5281/zenodo.14973403" }])).toEqual({
      kind: "on-site",
    });
    expect(plan([{ _id: "t", doi: "10.5281/ZENODO.17045289" }])).toEqual({
      kind: "on-site",
    });
  });

  it("counts an earlier import, draft or published, as on the site", () => {
    expect(plan([{ _id: "drafts.zenodo-14973403" }])).toEqual({ kind: "on-site" });
    expect(plan([{ _id: "zenodo-14973403" }])).toEqual({ kind: "on-site" });
  });
});

describe("softwareToTool", () => {
  it("builds a draft Tool keyed by the Zenodo concept id", () => {
    expect(softwareToTool(mapSoftware(investigut)!)).toEqual({
      _id: "drafts.zenodo-14973403",
      _type: "tool",
      name: "InvestiGut",
      description: "Finds proteins in gut metagenomes.",
      githubLink: "https://github.com/Matt-Schmitz/InvestiGUT",
      doi: "10.5281/zenodo.14973403",
    });
  });

  it("leaves out fields Zenodo did not give", () => {
    const bare = mapSoftware({
      id: 7,
      doi: "10.5281/zenodo.7",
      metadata: { title: "Bare" },
    })!;
    expect(softwareToTool(bare)).toEqual({
      _id: "drafts.zenodo-7",
      _type: "tool",
      name: "Bare",
      doi: "10.5281/zenodo.7",
    });
  });
});
