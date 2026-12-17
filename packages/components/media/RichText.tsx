import {
  PortableText,
  type PortableTextComponents,
  type PortableTextProps,
} from "@portabletext/react";
import { safeUrl, type SanityImage } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import ClickableImage from "./ClickableImage";

type ImageBlock = SanityImage & { alt?: string; caption?: string };

const components: PortableTextComponents = {
  types: {
    image: ({ value }: { value: ImageBlock }) => {
      const src = getUrlForImage()(value);
      if (!src) return null;
      return (
        <figure>
          <ClickableImage
            src={src}
            alt={value.alt || value.caption || "Figure"}
            className="aspect-video w-full overflow-hidden rounded-lg border bg-muted"
          />
          {value.caption && (
            <figcaption className="mt-2 text-sm text-muted-foreground">
              {value.caption}
            </figcaption>
          )}
        </figure>
      );
    },
    code: ({ value }: { value: { code?: string } }) => (
      <pre
        tabIndex={0}
        className="overflow-x-auto rounded-lg border bg-muted p-4 font-mono text-sm leading-relaxed"
      >
        <code>{value.code}</code>
      </pre>
    ),
  },
  marks: {
    link: ({ value, children }) => {
      const href = safeUrl(value?.href);
      // An unsafe scheme (javascript:, data:) renders as plain text.
      if (!href) return <>{children}</>;
      const external = /^https?:/i.test(href);
      return (
        <a
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="text-link"
        >
          {children}
        </a>
      );
    },
    code: ({ children }) => (
      <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.9em]">
        {children}
      </code>
    ),
  },
  block: {
    normal: ({ children }) => <p className="leading-7">{children}</p>,
    h2: ({ children }) => <h2 className="pt-4 text-2xl font-semibold">{children}</h2>,
    h3: ({ children }) => <h3 className="pt-2 text-xl font-semibold">{children}</h3>,
    h4: ({ children }) => <h4 className="text-lg font-semibold">{children}</h4>,
    blockquote: ({ children }) => (
      <blockquote className="border-l-2 border-primary pl-4 text-lg leading-relaxed">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="list-disc space-y-2 pl-6 leading-7">{children}</ul>
    ),
    number: ({ children }) => (
      <ol className="list-decimal space-y-2 pl-6 leading-7">{children}</ol>
    ),
  },
};

/** Sanity rich text, styled with the site's own tokens. */
export default function RichText({ value }: { value: PortableTextProps["value"] }) {
  return (
    <div className="max-w-[70ch] space-y-5">
      <PortableText value={value} components={components} />
    </div>
  );
}
