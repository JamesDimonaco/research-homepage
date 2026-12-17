import { defineField, defineType } from "sanity";
import { isBiocondaName, isPypiName } from "../plugins/github-import/packages";
import { normaliseDoi } from "../plugins/orcid-import/openalex";

const toolType = defineType({
  name: "tool",
  title: "Tool",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
    }),
    defineField({
      name: "githubLink",
      title: "GitHub Link",
      type: "url",
    }),
    defineField({
      name: "doi",
      title: "DOI",
      type: "string",
      description: "Citable DOI, such as one from a Zenodo release. Shown on the tool's card.",
      // The card links to doi.org, so anything else would be a broken link.
      validation: (Rule) =>
        Rule.custom((value?: string) =>
          !value || /^10\.\d{4,9}\/\S+$/.test(normaliseDoi(value) ?? "")
            ? true
            : "Enter a DOI, such as 10.5281/zenodo.1234567",
        ),
    }),
    defineField({
      name: "pypiPackage",
      title: "PyPI package",
      type: "string",
      description: "Name on pypi.org, such as ORForise. The card shows the pip install command.",
      validation: (Rule) =>
        Rule.custom((value?: string) =>
          !value || isPypiName(value) ? true : "Enter a PyPI package name, such as ORForise",
        ),
    }),
    defineField({
      name: "biocondaPackage",
      title: "Bioconda package",
      type: "string",
      description: "Name in Bioconda, such as orforise. The card shows the conda install command.",
      validation: (Rule) =>
        Rule.custom((value?: string) =>
          !value || isBiocondaName(value)
            ? true
            : "Enter a Bioconda package name in lower case, such as orforise",
        ),
    }),
    defineField({
      name: "linkButtonText",
      title: "Link Button Text",
      type: "string",
      description: "Custom text for the link button (defaults to 'View on GitHub')",
      initialValue: "View on GitHub",
    }),
    defineField({
      name: "image",
      title: "Image",
      type: "image",
      options: {
        hotspot: true,
      },
    }),
  ],
});

export default toolType;
