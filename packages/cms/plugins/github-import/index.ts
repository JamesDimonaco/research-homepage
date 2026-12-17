import { definePlugin } from "sanity";
import { GithubIcon } from "@sanity/icons";
import { GithubImportTool } from "./GithubImportTool";

/**
 * Adds an "Import from GitHub" tool to the Studio nav. Lists a user's public
 * repositories and creates the ticked ones as draft `tool` documents, skipping
 * any whose GitHub link is already on a Tool.
 *
 * Register in an app's sanity.config.ts plugins array: `githubImportTool()`.
 */
export const githubImportTool = definePlugin({
  name: "github-import",
  tools: [
    {
      name: "github-import",
      title: "Import from GitHub",
      icon: GithubIcon,
      component: GithubImportTool,
    },
  ],
});
