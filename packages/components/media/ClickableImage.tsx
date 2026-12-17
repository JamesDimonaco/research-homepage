"use client";

import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Badge,
  cn,
} from "@research-homepage/ui";

interface ClickableImageProps {
  src: string;
  alt: string;
  featured?: boolean;
  className?: string;
}

export default function ClickableImage({
  src,
  alt,
  featured = false,
  className,
}: ClickableImageProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Enlarge image: ${alt}`}
          className={cn(
            "relative block cursor-zoom-in outline-none focus-visible:ring-3 focus-visible:ring-foreground",
            className,
          )}
        >
          <Image src={src} alt={alt} fill className="object-cover" priority />
          {featured && (
            <Badge variant="secondary" className="absolute top-4 right-4">
              Featured
            </Badge>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="h-[90vh] max-w-[95vw] p-2 sm:max-w-[95vw]">
        <DialogTitle className="sr-only">{alt}</DialogTitle>
        <div className="relative size-full">
          <Image src={src} alt={alt} fill className="object-contain" sizes="95vw" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
