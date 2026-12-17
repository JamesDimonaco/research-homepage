import CopyButton from "./CopyButton";
import { toBibTeX, type CitablePublication } from "./bibtex";

/** Copies a BibTeX entry for the publication to the clipboard. */
export default function CiteButton({ publication }: { publication: CitablePublication }) {
  return (
    <CopyButton
      text={toBibTeX(publication)}
      label={
        <>
          Cite<span className="sr-only">: copy BibTeX for {publication.title}</span>
        </>
      }
      copiedLabel="BibTeX copied"
    />
  );
}
