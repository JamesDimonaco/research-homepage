import type { MetadataRoute } from "next";
import { siteUrl } from "./site";

// /studio is not blocked here: it carries a noindex tag, which crawlers must be able to read.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: new URL("/sitemap.xml", siteUrl).href,
  };
}
