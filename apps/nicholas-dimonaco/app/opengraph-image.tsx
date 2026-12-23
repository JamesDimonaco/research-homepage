import type { HomePage } from "@research-homepage/cms";
import { ogImageSize, profileOgImage } from "@research-homepage/components/og-image";
import { sanityFetch } from "@/sanity/lib/client";
import { urlForImage } from "@/sanity/lib/image";

export const alt = "Dr. Nicholas Dimonaco";
export const size = ogImageSize;
export const contentType = "image/png";

export default async function OpengraphImage() {
  const homePage = await sanityFetch<HomePage | null>({ query: `*[_type == "homePage"][0]` });

  return profileOgImage({
    name: homePage?.name || "Dr. Nicholas Dimonaco",
    subtitle: `Computational Biologist${homePage?.affiliation ? `, ${homePage.affiliation}` : ""}`,
    photoUrl: homePage?.image && urlForImage(homePage.image),
  });
}
