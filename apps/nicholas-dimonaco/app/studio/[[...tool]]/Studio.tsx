"use client";

import dynamic from "next/dynamic";

// Rendering Sanity on the server bundles jsdom, whose sync-XHR worker reads
// stdin at import and crashes `next start`. The Studio runs in the browser only.
export const Studio = dynamic(
  async () => {
    const [{ NextStudio }, { default: config }] = await Promise.all([
      import("next-sanity/studio"),
      import("../../../sanity.config"),
    ]);
    return function LoadedStudio() {
      return <NextStudio config={config} />;
    };
  },
  { ssr: false },
);
