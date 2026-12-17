import { describe, expect, it } from "vitest";
import {
  flagExisting,
  fullDate,
  mapAccessType,
  mapLicense,
  mapRecord,
  splitRecords,
  stripHtml,
  toDatasetDocument,
} from "./zenodo";

const record = {
  id: 10038476,
  doi: "10.5281/zenodo.10038476",
  conceptdoi: "10.5281/zenodo.10038475",
  conceptrecid: "10038475",
  metadata: {
    title: "MiProGut: a Gut Protein Catalogue",
    version: "1.2",
    publication_date: "2023-10-25",
    license: { id: "cc-by-4.0" },
    access_right: "open",
    description: "<p>Proteins from the <em>human</em> gut.</p>",
    resource_type: { type: "dataset" },
  },
  links: { self_html: "https://zenodo.org/records/10038476" },
};

describe("stripHtml", () => {
  it("drops script and style content, not just the tags", () => {
    const out = stripHtml(
      '<p>Safe</p><script>alert("x")</script><style>p{color:red}</style><p>text</p>',
    );
    expect(out).toBe("Safe\ntext");
  });

  it("drops a script that is never closed", () => {
    expect(stripHtml("Before<script>steal()")).toBe("Before");
  });

  it("removes every other tag, including ones with attributes", () => {
    expect(
      stripHtml('See <a href="https://x.org" onclick="evil()">the <b>paper</b></a>.'),
    ).toBe("See the paper.");
  });

  it("turns block tags and <br> into line breaks", () => {
    expect(stripHtml("<p>One</p><p>Two<br/>Three</p><ul><li>Four</li></ul>")).toBe(
      "One\nTwo\nThree\nFour",
    );
  });

  it("decodes the common entities once", () => {
    expect(stripHtml("1 &lt; 2 &amp; 3&nbsp;&gt; 2, &quot;q&quot; &#39;a&#x27;")).toBe(
      "1 < 2 & 3 > 2, \"q\" 'a'",
    );
    expect(stripHtml("&amp;lt;b&amp;gt;")).toBe("&lt;b&gt;");
  });

  it("collapses whitespace", () => {
    expect(stripHtml("  <p>a \n\t b</p>\n\n\n<p>  c </p> ")).toBe("a b\nc");
  });
});

describe("mapLicense", () => {
  it.each([
    ["cc-zero", "CC0"],
    ["cc0-1.0", "CC0"],
    ["cc-by-4.0", "CC-BY-4.0"],
    ["cc-by-sa-4.0", "CC-BY-SA-4.0"],
    ["cc-by-nc-4.0", "CC-BY-NC-4.0"],
    ["mit", "MIT"],
    // Zenodo sends this legacy id on real records
    ["mit-license", "MIT"],
    ["apache-2.0", "Apache-2.0"],
    ["gpl-3.0", "GPL-3.0"],
    ["gpl-3.0-only", "GPL-3.0"],
    ["gpl-3.0-or-later", "GPL-3.0"],
    ["CC-BY-4.0", "CC-BY-4.0"],
  ])("maps %s to %s", (zenodoId, expected) => {
    expect(mapLicense(zenodoId)).toBe(expected);
  });

  it.each(["cc-by-nc-nd-4.0", "cc-by-3.0", "gpl-2.0-only", "other-open", ""])(
    "leaves %j unset rather than guessing",
    (zenodoId) => {
      expect(mapLicense(zenodoId)).toBeUndefined();
    },
  );

  it("leaves a missing licence unset", () => {
    expect(mapLicense(undefined)).toBeUndefined();
  });
});

describe("mapAccessType", () => {
  it("maps open and restricted only", () => {
    expect(mapAccessType("open")).toBe("open");
    expect(mapAccessType("restricted")).toBe("restricted");
    expect(mapAccessType("embargoed")).toBeUndefined();
    expect(mapAccessType("closed")).toBeUndefined();
    expect(mapAccessType(undefined)).toBeUndefined();
  });
});

describe("fullDate", () => {
  it("keeps a full YYYY-MM-DD date", () => {
    expect(fullDate("2023-10-25")).toBe("2023-10-25");
  });

  it("drops partial dates and ranges, which the date field would reject", () => {
    expect(fullDate("2023")).toBeUndefined();
    expect(fullDate("2023-10")).toBeUndefined();
    expect(fullDate("2023-10-25/2023-11-01")).toBeUndefined();
    expect(fullDate(undefined)).toBeUndefined();
  });
});

describe("mapRecord", () => {
  it("maps a Zenodo record onto the dataset fields", () => {
    expect(mapRecord(record)).toEqual({
      recordId: "10038476",
      documentId: "zenodo-10038475",
      title: "MiProGut: a Gut Protein Catalogue",
      slug: "miprogut-a-gut-protein-catalogue",
      doi: "10.5281/zenodo.10038476",
      conceptDoi: "10.5281/zenodo.10038475",
      version: "1.2",
      releaseDate: "2023-10-25",
      description: "Proteins from the human gut.",
      repositoryUrl: "https://zenodo.org/records/10038476",
      license: "CC-BY-4.0",
      zenodoLicenseId: "cc-by-4.0",
      accessType: "open",
      alreadyExists: false,
    });
  });

  it("normalises the DOI so dedupe matches what is stored", () => {
    const mapped = mapRecord({
      ...record,
      doi: "https://doi.org/10.5281/ZENODO.10038476",
    });
    expect(mapped?.doi).toBe("10.5281/zenodo.10038476");
  });

  it("keeps the Zenodo licence id when it cannot be mapped", () => {
    const mapped = mapRecord({
      ...record,
      metadata: { ...record.metadata, license: { id: "cc-by-nc-nd-4.0" } },
    });
    expect(mapped?.license).toBeUndefined();
    expect(mapped?.zenodoLicenseId).toBe("cc-by-nc-nd-4.0");
  });

  it("caps the slug at 96 characters", () => {
    const mapped = mapRecord({
      ...record,
      metadata: { ...record.metadata, title: "word ".repeat(40) },
    });
    expect(mapped?.slug.length).toBeLessThanOrEqual(96);
    expect(mapped?.slug.endsWith("-")).toBe(false);
  });

  it("builds the record page URL when the response carries no HTML link", () => {
    const mapped = mapRecord({ ...record, links: {} });
    expect(mapped?.repositoryUrl).toBe("https://zenodo.org/records/10038476");
  });

  it("skips a record with no id or no title", () => {
    expect(mapRecord({ ...record, id: undefined })).toBeNull();
    expect(
      mapRecord({ ...record, metadata: { ...record.metadata, title: "  " } }),
    ).toBeNull();
  });
});

describe("splitRecords", () => {
  it("keeps datasets and counts the software left out", () => {
    const software = {
      ...record,
      id: 2,
      metadata: { ...record.metadata, resource_type: { type: "software" } },
    };
    const poster = {
      ...record,
      id: 3,
      metadata: { ...record.metadata, resource_type: { type: "poster" } },
    };
    const { datasets, softwareCount } = splitRecords([
      record,
      software,
      software,
      poster,
    ]);
    expect(datasets.map((d) => d.recordId)).toEqual(["10038476"]);
    expect(softwareCount).toBe(2);
  });
});

describe("flagExisting", () => {
  const mapped = mapRecord(record)!;

  it("flags a record whose DOI is already on a Dataset", () => {
    const [flagged] = flagExisting([mapped], [
      "https://doi.org/10.5281/Zenodo.10038476",
    ], []);
    expect(flagged?.alreadyExists).toBe(true);
  });

  it("flags a record whose concept DOI is already on a Dataset", () => {
    const [flagged] = flagExisting([mapped], ["10.5281/zenodo.10038475"], []);
    expect(flagged?.alreadyExists).toBe(true);
  });

  it("leaves a new record importable", () => {
    const [flagged] = flagExisting([mapped], ["10.5281/zenodo.999"], []);
    expect(flagged?.alreadyExists).toBe(false);
  });

  // The site stores the version DOI only. A new Zenodo version has a new id
  // and DOI, so only the concept id ties it to the earlier import.
  it("flags a new version of a dataset that was imported before", () => {
    const v2 = mapRecord({
      ...record,
      id: 20000000,
      doi: "10.5281/zenodo.20000000",
      conceptdoi: undefined,
    })!;
    expect(
      flagExisting([v2], ["10.5281/zenodo.10038476"], ["zenodo-10038475"])[0]
        ?.alreadyExists,
    ).toBe(true);
    expect(
      flagExisting([v2], [], ["drafts.zenodo-10038475"])[0]?.alreadyExists,
    ).toBe(true);
  });
});

describe("toDatasetDocument", () => {
  it("builds a draft with a deterministic id so a repeat run cannot duplicate", () => {
    expect(toDatasetDocument(mapRecord(record)!)).toEqual({
      _id: "drafts.zenodo-10038475",
      _type: "dataset",
      title: "MiProGut: a Gut Protein Catalogue",
      slug: { _type: "slug", current: "miprogut-a-gut-protein-catalogue" },
      doi: "10.5281/zenodo.10038476",
      version: "1.2",
      releaseDate: "2023-10-25",
      description: "Proteins from the human gut.",
      repositoryUrl: "https://zenodo.org/records/10038476",
      license: "CC-BY-4.0",
      accessType: "open",
      featured: false,
    });
  });

  it("omits what Zenodo did not give, and never falls back to a licence", () => {
    const doc = toDatasetDocument(
      mapRecord({
        id: 7,
        metadata: {
          title: "Bare",
          publication_date: "2020",
          license: { id: "other-open" },
          access_right: "embargoed",
          resource_type: { type: "dataset" },
        },
      })!,
    );
    expect(doc).toEqual({
      _id: "drafts.zenodo-7",
      _type: "dataset",
      title: "Bare",
      slug: { _type: "slug", current: "bare" },
      repositoryUrl: "https://zenodo.org/records/7",
      featured: false,
    });
  });
});
