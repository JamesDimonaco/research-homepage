"use client";

/**
 * This configuration is used to for the Sanity Studio that's mounted on the `/app/studio/[[...tool]]/page.tsx` route
 */

import { visionTool } from "@sanity/vision";
import { defineConfig, type Config } from "sanity";
import { structureTool } from "sanity/structure";
import {
  githubImportTool,
  orcidImportTool,
  zenodoImportTool,
} from "@research-homepage/cms/studio";

// Go to https://www.sanity.io/docs/api-versioning to learn how API versioning works
const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2024-06-10";

const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "e3p73cme";

import { schema } from "./sanity/schema";

const config: Config = defineConfig({
  basePath: "/studio",
  projectId,
  dataset,
  // Add and edit the content schema in the './sanity/schema' folder
  schema,
  plugins: [
    structureTool(),
    // "Import from ORCID" tool — bulk-imports publications from OpenAlex as drafts
    orcidImportTool(),
    // Draft Tools from a GitHub account, draft Datasets from Zenodo
    githubImportTool(),
    zenodoImportTool(),
    // Vision is a tool that lets you query your content with GROQ in the studio
    // https://www.sanity.io/docs/the-vision-plugin
    visionTool({ defaultApiVersion: apiVersion }),
  ],
  vite: (config: any) => ({
    ...config,
    resolve: {
      ...config.resolve,
      dedupe: ['@sanity/ui', '@sanity/icons', 'react', 'react-dom', 'styled-components'],
    },
  }),
});

export default config;
