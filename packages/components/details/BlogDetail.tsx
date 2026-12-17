import Link from "next/link";
import type { Blog } from "@research-homepage/cms";
import { readingMinutes } from "../cards/BlogCard";
import { formatDate, humanise } from "../format";
import RichText from "../media/RichText";
import ShareButton from "../media/ShareButton";
import { DetailPage, DetailSection, TagList } from "./DetailPage";

export default function BlogDetail({ post }: { post: Blog }) {
  const minutes = post.readingTime || readingMinutes(post.content ?? []);

  return (
    <DetailPage
      back={{ href: "/blog", label: "All posts" }}
      meta={[
        <time key="date" dateTime={post.publishedAt}>
          {formatDate(post.publishedAt)}
        </time>,
        `${minutes} min read`,
        post.author && `By ${post.author}`,
        ...(post.categories ?? []).map(humanise),
        post.featured && "Featured",
      ]}
      title={post.title}
      lead={post.excerpt}
      image={post.featuredImage}
    >
      {post.content && <RichText value={post.content} />}

      {post.tags && post.tags.length > 0 && (
        <DetailSection title="Tags">
          <TagList tags={post.tags} />
        </DetailSection>
      )}

      {post.relatedPosts && post.relatedPosts.length > 0 && (
        <DetailSection title="Related posts">
          <ul className="space-y-4">
            {post.relatedPosts.map((related) => (
              <li key={related._id}>
                <Link href={`/blog/${related.slug.current}`} className="text-link font-medium">
                  {related.title}
                </Link>
                {related.excerpt && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {related.excerpt}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </DetailSection>
      )}

      <ShareButton title={post.title} text={post.excerpt} />
    </DetailPage>
  );
}
