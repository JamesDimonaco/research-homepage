"use client";

import type { ComponentProps } from "react";
import { track } from "@vercel/analytics";

interface TrackedLinkProps extends ComponentProps<"a"> {
  event: "Go to email form" | "See real site" | "Send email";
  /** Which link was clicked. Fixed text only: the page promises that typed text stays in the browser. */
  from: string;
}

export function TrackedLink({ event, from, ...props }: TrackedLinkProps) {
  return <a {...props} onClick={() => track(event, { from })} />;
}
