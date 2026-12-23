import { createSanityClient, createSectionMetadata } from "@research-homepage/cms";
import { apiVersion, dataset, projectId, useCdn } from "../env";

const { client, sanityFetch } = createSanityClient({
  projectId,
  dataset,
  apiVersion,
  useCdn,
});

const sectionMetadata = createSectionMetadata(sanityFetch);

export { client, sanityFetch, sectionMetadata };
