import Image from "next/image";
import Link from "next/link";
import { cn } from "@research-homepage/ui";
import { safeUrl, type Section as SectionType } from "@research-homepage/cms";
import { RiArrowRightUpLine } from "@remixicon/react";
import { getUrlForImage } from "../config";

const Section = ({
  title,
  image,
  text,
  orientation,
  linkUrl: rawLinkUrl,
  openInNewTab,
}: SectionType) => {
  const linkUrl = safeUrl(rawLinkUrl);
  const imageUrl = image ? getUrlForImage()(image) : null;
  const isExternal = linkUrl?.startsWith("http");
  const newTab = openInNewTab || isExternal;

  return (
    <section className="py-12 md:py-16">
      <div
        className={cn(
          "container mx-auto grid items-center gap-8 px-4 md:px-6 lg:px-8",
          imageUrl && "md:grid-cols-2 md:gap-12",
        )}
      >
        {imageUrl && (
          <div
            className={cn(
              "relative aspect-[4/3] overflow-hidden rounded-lg bg-muted",
              orientation === "imageRight" && "md:order-2",
            )}
          >
            <Image
              src={imageUrl}
              fill
              alt=""
              sizes="(max-width: 768px) 100vw, 36rem"
              className="object-cover"
            />
          </div>
        )}
        <div className="max-w-[65ch] min-w-0 space-y-4">
          <h2 className="text-2xl font-semibold md:text-3xl">
            {linkUrl ? (
              <Link
                href={linkUrl}
                target={newTab ? "_blank" : undefined}
                rel={newTab ? "noopener noreferrer" : undefined}
                className="text-link"
              >
                {title}
                {isExternal && (
                  <RiArrowRightUpLine
                    aria-label="(external site)"
                    className="ml-1 inline size-5 text-muted-foreground"
                  />
                )}
              </Link>
            ) : (
              title
            )}
          </h2>
          <p className="leading-7 wrap-anywhere">{text}</p>
        </div>
      </div>
    </section>
  );
};

export default Section;
