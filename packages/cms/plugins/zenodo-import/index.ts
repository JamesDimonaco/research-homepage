import { definePlugin } from "sanity";
import { DatabaseIcon } from "@sanity/icons";
import { ZenodoImportTool } from "./ZenodoImportTool";

/**
 * Adds an "Import from Zenodo" tool to the Studio nav. It finds the Zenodo
 * records for the ORCID iD on the Home Page. Datasets become draft `dataset`
 * documents. Software becomes a draft `tool` with a citable DOI, or adds its
 * DOI to a draft of the Tool with the same GitHub repo. Anything already on
 * the site is skipped.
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
