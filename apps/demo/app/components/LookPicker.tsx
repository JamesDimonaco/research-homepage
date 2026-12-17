"use client";

import { useState, type CSSProperties } from "react";
import { OptionGroup } from "./OptionGroup";

// Each colour: swatch, then accent and text-on-accent for light and dark.
const COLOURS = {
  green: { name: "Green", swatch: "#16a34a", light: "#15803d", dark: "#4ade80", onDark: "#052e16" },
  blue: { name: "Blue", swatch: "#2563eb", light: "#1d4ed8", dark: "#60a5fa", onDark: "#0b1a3a" },
  rose: { name: "Rose", swatch: "#e11d48", light: "#be123c", dark: "#fb7185", onDark: "#3b0613" },
  violet: { name: "Violet", swatch: "#7c3aed", light: "#6d28d9", dark: "#a78bfa", onDark: "#1c0b3d" },
  amber: { name: "Amber", swatch: "#d97706", light: "#b45309", dark: "#fbbf24", onDark: "#2e1a02" },
} as const;

const FONTS = {
  sans: "var(--font-sans)",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "var(--font-mono)",
} as const;

const CORNERS = { square: "0px", soft: "8px", round: "18px" } as const;

type Colour = keyof typeof COLOURS;
type Font = keyof typeof FONTS;
type Corner = keyof typeof CORNERS;

const colourOptions = (Object.keys(COLOURS) as Colour[]).map((key) => ({
  value: key,
  label: (
    <>
      <span
        className="size-3 rounded-full"
        style={{ background: COLOURS[key].swatch }}
        aria-hidden="true"
      />
      {COLOURS[key].name}
    </>
  ),
}));

const fontOptions: { value: Font; label: React.ReactNode }[] = [
  { value: "sans", label: "Sans" },
  { value: "serif", label: <span style={{ fontFamily: FONTS.serif }}>Serif</span> },
  { value: "mono", label: <span className="font-mono">Mono</span> },
];

const cornerOptions: { value: Corner; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "soft", label: "Soft" },
  { value: "round", label: "Round" },
];

export function LookPicker() {
  const [colour, setColour] = useState<Colour>("green");
  const [font, setFont] = useState<Font>("sans");
  const [corner, setCorner] = useState<Corner>("soft");

  const c = COLOURS[colour];
  const sampleStyle = {
    "--a-light": c.light,
    "--af-light": "#ffffff",
    "--a-dark": c.dark,
    "--af-dark": c.onDark,
    "--r": CORNERS[corner],
    fontFamily: FONTS[font],
  } as CSSProperties;

  return (
    <div className="rounded-xl border bg-muted/40 p-5 sm:p-6">
      <form aria-label="Try a look" className="space-y-4">
        <OptionGroup legend="Colour" name="look-colour" options={colourOptions} value={colour} onChange={setColour} />
        <OptionGroup legend="Font" name="look-font" options={fontOptions} value={font} onChange={setFont} />
        <OptionGroup legend="Corners" name="look-corners" options={cornerOptions} value={corner} onChange={setCorner} />
      </form>

      <div
        aria-hidden="true"
        style={sampleStyle}
        className="mt-5 overflow-hidden rounded-[calc(var(--r)+2px)] border bg-background [--a:var(--a-light)] [--af:var(--af-light)] dark:[--a:var(--a-dark)] dark:[--af:var(--af-dark)]"
      >
        <div className="flex items-center justify-between gap-4 border-b px-4 py-2.5 text-[0.8125rem]">
          <span className="font-semibold">Dr Your Name</span>
          <span className="flex gap-3 whitespace-nowrap text-muted-foreground">
            <span>Home</span>
            <span>Talks</span>
            <span>Publications</span>
          </span>
        </div>
        <div className="px-4 pt-4 pb-5">
          <p className="text-2xl leading-tight font-bold tracking-tight">Publications</p>
          <div className="mt-3.5 rounded-(--r) border p-3.5">
            <p className="text-[0.9375rem] leading-snug font-semibold">
              The title of your latest paper goes here
            </p>
            <span className="mt-2 inline-block rounded-[calc(var(--r)/2)] border border-(--a) px-1.5 py-px text-[0.6875rem] font-semibold text-(--a)">
              Published
            </span>
            <div className="mt-2 h-1.5 rounded-full bg-muted" />
            <div className="mt-2 h-1.5 w-4/5 rounded-full bg-muted" />
            <div className="mt-3.5 flex gap-2 text-xs font-semibold">
              <span className="rounded-(--r) border border-(--a) bg-(--a) px-3 py-1.5 text-(--af)">
                Read
              </span>
              <span className="rounded-(--r) border px-3 py-1.5">Cite</span>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-[0.8125rem] text-muted-foreground">
        A sketch, not a real site. The real picker has far more choices.
      </p>
    </div>
  );
}
