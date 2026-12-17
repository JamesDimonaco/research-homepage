"use client";

import { useId, useState } from "react";
import { cn } from "@research-homepage/ui";

interface ExpandableTextProps {
  text: string;
  /** What the text is, for the toggle label: "Show full abstract". */
  noun: string;
  className?: string;
}

/** Long text clamped to three lines, with a button to read all of it. */
export default function ExpandableText({ text, noun, className }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <div className={className}>
      <p id={id} className={cn("leading-relaxed", !expanded && "line-clamp-3")}>
        {text}
      </p>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded(!expanded)}
        className="text-link mt-1 rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        {expanded ? `Hide ${noun}` : `Show full ${noun}`}
      </button>
    </div>
  );
}
