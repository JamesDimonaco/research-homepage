"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Button,
} from "@research-homepage/ui";
import { RiCloseLine, RiZoomInLine, RiZoomOutLine } from "@remixicon/react";

interface PublicationImageProps {
  src: string;
  alt: string;
  title: string;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.25;
const PAN_STEP = 40;
const ORIGIN = { x: 0, y: 0 };

export function PublicationImage({ src, alt, title }: PublicationImageProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState(ORIGIN);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  const zoom = (delta: number) =>
    setScale((prev) => Math.min(Math.max(prev + delta, MIN_SCALE), MAX_SCALE));
  const pan = (dx: number, dy: number) =>
    setPosition((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
  const reset = () => {
    setScale(1);
    setPosition(ORIGIN);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Leave browser shortcuts such as Cmd+= (page zoom) alone.
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const actions: Record<string, () => void> = {
      "+": () => zoom(ZOOM_STEP),
      "=": () => zoom(ZOOM_STEP),
      "-": () => zoom(-ZOOM_STEP),
      "0": reset,
      ArrowLeft: () => pan(PAN_STEP, 0),
      ArrowRight: () => pan(-PAN_STEP, 0),
      ArrowUp: () => pan(0, PAN_STEP),
      ArrowDown: () => pan(0, -PAN_STEP),
    };
    const action = actions[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  };

  return (
    <Dialog onOpenChange={(open) => !open && reset()}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Enlarge figure: ${title}`}
          className="relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-lg border bg-background outline-none focus-visible:ring-3 focus-visible:ring-foreground"
        >
          <Image
            src={src}
            alt={alt}
            fill
            className="object-contain"
            sizes="(max-width: 768px) 100vw, 300px"
          />
        </button>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        onKeyDown={handleKeyDown}
        className="flex h-[90vh] max-w-[95vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-[95vw]"
      >
        <div className="flex items-center justify-between gap-4 border-b px-4 py-2">
          <DialogTitle className="truncate font-heading text-sm font-medium">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Press plus or minus to zoom, 0 to reset, and the arrow keys to move the figure.
          </DialogDescription>
          <div className="flex shrink-0 items-center gap-1">
            <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
              {Math.round(scale * 100)}%
            </span>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Zoom out"
              onClick={() => zoom(-ZOOM_STEP)}
              disabled={scale <= MIN_SCALE}
            >
              <RiZoomOutLine />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Zoom in"
              onClick={() => zoom(ZOOM_STEP)}
              disabled={scale >= MAX_SCALE}
            >
              <RiZoomInLine />
            </Button>
            <Button size="sm" variant="ghost" onClick={reset}>
              Reset
            </Button>
            <DialogClose asChild>
              <Button size="icon-sm" variant="ghost" aria-label="Close">
                <RiCloseLine />
              </Button>
            </DialogClose>
          </div>
        </div>

        <div
          className="relative flex-1 overflow-hidden bg-muted"
          style={{ cursor: dragStart ? "grabbing" : "grab" }}
          onMouseDown={(e) =>
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
          }
          onMouseMove={(e) =>
            dragStart &&
            setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y })
          }
          onMouseUp={() => setDragStart(null)}
          onMouseLeave={() => setDragStart(null)}
        >
          <div
            className="absolute inset-0 flex items-center justify-center p-4"
            style={{
              transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
              transition: dragStart ? "none" : "transform 0.2s ease-out",
            }}
          >
            <Image
              src={src}
              alt={alt}
              width={1200}
              height={1200}
              draggable={false}
              className="max-h-full w-auto max-w-full object-contain"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
