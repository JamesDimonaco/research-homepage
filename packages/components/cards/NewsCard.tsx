import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, cn } from "@research-homepage/ui";
import { News } from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { formatDate, humanise } from "../format";

interface NewsCardProps {
  news: News;
  featured?: boolean;
  /** Use "h3" when the cards sit under a section heading. */
  heading?: "h2" | "h3";
}

export default function NewsCard({ news, featured = false, heading: Heading = "h2" }: NewsCardProps) {
  const imageUrl = news.image ? getUrlForImage()(news.image) : null;
  const related = [
    news.relatedProject?.title,
    news.relatedPublication?.title,
    news.relatedTool?.name,
  ].filter(Boolean);

  return (
    <Card className={cn("relative h-full", imageUrl && "pt-0")}>
      {imageUrl && (
        <div className={cn("relative bg-muted", featured ? "h-64" : "h-48")}>
          <Image src={imageUrl} alt="" fill className="object-cover" />
        </div>
      )}
      <CardContent className="flex flex-1 flex-col gap-3">
        <p className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
          <time dateTime={news.date}>{formatDate(news.date)}</time>
          <span>{humanise(news.category)}</span>
          {news.featured && <span>Featured</span>}
        </p>
        <Heading className={cn("leading-snug font-semibold", featured ? "text-2xl" : "text-lg")}>
          <Link
            href={`/news/${news.slug.current}`}
            className="py-0.5 decoration-primary decoration-2 underline-offset-4 after:absolute after:inset-0 hover:underline"
          >
            {news.title}
          </Link>
        </Heading>
        <p className="line-clamp-3 leading-relaxed">{news.summary}</p>
        {news.tags && news.tags.length > 0 && (
          <p className="text-muted-foreground">{news.tags.join(", ")}</p>
        )}
        {related.length > 0 && (
          <p className="mt-auto border-t pt-3 text-muted-foreground">
            Related: {related.join(", ")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
