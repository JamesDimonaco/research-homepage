"use client";

import { useState } from "react";
import { Button } from "@research-homepage/ui";

interface CopyButtonProps {
  text: string;
  label: React.ReactNode;
  copiedLabel: string;
}

/** Copies text to the clipboard and confirms it for two seconds. */
export default function CopyButton({ text, label, copiedLabel }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The Clipboard API is missing or blocked on insecure origins. The button then gives no confirmation.
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={handleCopy}>
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </Button>
  );
}
