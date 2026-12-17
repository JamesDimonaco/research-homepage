import type { SanityClient } from "sanity";

export type StoredDocument = Record<string, unknown> & {
  _id: string;
  _type: string;
};

/** A published document as a new draft, so an edit stays unpublished. */
export function draftCopy(published: StoredDocument): StoredDocument {
  const { _rev, _createdAt, _updatedAt, ...fields } = published;
  return { ...fields, _id: `drafts.${published._id}` };
}

/**
 * Sets the fields a Tool lacks on its draft, so the live Tool only changes when
 * the researcher publishes. An existing draft keeps its other edits.
 */
export async function fillToolDraft(
  client: SanityClient,
  toolId: string,
  fields: Record<string, string>,
): Promise<void> {
  const published = await client.fetch<StoredDocument | null>(
    `*[_id == $id][0]`,
    { id: toolId },
    { perspective: "raw" },
  );
  const tx = client.transaction();
  if (published) tx.createIfNotExists(draftCopy(published));
  await tx.patch(`drafts.${toolId}`, (p) => p.setIfMissing(fields)).commit();
}
