import Link from "next/link";
import Image from "next/image";
import { Blog } from "@research-homepage/cms";
import { Card, CardContent, cn } from "@research-homepage/ui";
import { getUrlForImage } from "../config";
import { formatDate } from "../format";

interface BlogCardProps {
  post: Blog;
  featured?: boolean;
}

interface TextBlock {
  _type: string;
  children?: { text?: string }[];
}

const WORDS_PER_MINUTE = 200;

const readingMinutes = (content: TextBlock[]) => {
  const words = content
    .filter((block) => block._type === "block")
    .flatMap((block) => block.children ?? [])
    .map((child) => child.text ?? "")
    .join(" ")
    .split(/\s+/).length;
  return Math.ceil(words / WORDS_PER_MINUTE);
};

export default function BlogCard({ post, featured = false }: BlogCardProps) {
  const imageUrl = post.featuredImage ? getUrlForImage()(post.featuredImage) : null;
  const minutes = post.readingTime || readingMinutes(post.content ?? []);

  return (
    <Card className={cn("relative h-full", imageUrl && "pt-0")}>
      {imageUrl && (
        <div className={cn("relative bg-muted", featured ? "h-64" : "h-48")}>
          <Image
            src={imageUrl}
            alt={post.featuredImage?.alt || ""}
            fill
            className="object-cover"
          />
        </div>
      )}
      <CardContent className="flex flex-1 flex-col gap-3">
        {(post.featured || post.categories?.length) && (
          <p className="text-muted-foreground">
            {[post.featured && "Featured", ...(post.categories?.slice(0, 2) ?? [])]
              .filter(Boolean)
              .join(", ")}
          </p>
        )}
        <h3 className={cn("leading-snug font-semibold", featured ? "text-2xl" : "text-lg")}>
          <Link
            href={`/blog/${post.slug.current}`}
            className="decoration-primary decoration-2 underline-offset-4 after:absolute after:inset-0 hover:underline"
          >
            {post.title}
          </Link>
        </h3>
        <p className="line-clamp-3 leading-relaxed">{post.excerpt}</p>
        <p className="mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-2 text-muted-foreground">
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          <span>{minutes} min read</span>
          {post.author && <span>{post.author}</span>}
        </p>
      </CardContent>
    </Card>
  );
}
