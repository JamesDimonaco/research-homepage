import { definePlugin } from "sanity";
import { DatabaseIcon } from "@sanity/icons";
import { ZenodoImportTool } from "./ZenodoImportTool";

/**
 * Adds an "Import from Zenodo" tool to the Studio nav. It finds the Zenodo
 * datasets for the ORCID iD on the Home Page and creates them as draft
 * `dataset` documents, skipping any whose DOI is already on the site.
 *
 * Register in an app's sanity.config.ts plugins array: `zenodoImportTool()`.
 */
export const zenodoImportTool = definePlugin({
  name: "zenodo-import",
  tools: [
    {
      name: "zenodo-import",
      title: "Import from Zenodo",
      icon: DatabaseIcon,
      component: ZenodoImportTool,
    },
  ],
});
