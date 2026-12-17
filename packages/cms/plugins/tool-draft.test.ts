import { describe, expect, it } from "vitest";
import { draftCopy } from "./tool-draft";

describe("draftCopy", () => {
  it("copies a published Tool into its draft id, without system fields", () => {
    expect(
      draftCopy({
        _id: "tool-1",
        _type: "tool",
        _rev: "abc",
        _createdAt: "2024-01-01T00:00:00Z",
        _updatedAt: "2024-01-02T00:00:00Z",
        name: "ORForise",
        githubLink: "https://github.com/NickJD/ORForise",
      }),
    ).toEqual({
      _id: "drafts.tool-1",
      _type: "tool",
      name: "ORForise",
      githubLink: "https://github.com/NickJD/ORForise",
    });
  });
});
