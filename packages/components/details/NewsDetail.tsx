import Link from "next/link";
import type { News } from "@research-homepage/cms";
import { safeUrl } from "@research-homepage/cms";
import { formatDate, humanise } from "../format";
import RichText from "../media/RichText";
import ShareButton from "../media/ShareButton";
import { DetailPage, DetailSection, ExternalLink, Facts, TagList } from "./DetailPage";

export default function NewsDetail({ news }: { news: News }) {
  const paper = news.relatedPublication;
  const paperUrl = safeUrl(paper?.googleScholarLink);
  const tool = news.relatedTool;
  const toolUrl = safeUrl(tool?.githubLink);

  return (
    <DetailPage
      back={{ href: "/news", label: "All news" }}
      meta={[
        humanise(news.category),
        <time key="date" dateTime={news.date}>
          {formatDate(news.date)}
        </time>,
        news.featured && "Featured",
      ]}
      title={news.title}
      lead={news.summary}
      image={news.image}
    >
      {news.content && <RichText value={news.content} />}

      {(news.relatedProject || paper || tool) && (
        <DetailSection title="Related work">
          <Facts
            rows={[
              [
                "Project",
                news.relatedProject && (
                  <Link href={`/projects/${news.relatedProject.slug.current}`} className="text-link">
                    {news.relatedProject.title}
                  </Link>
                ),
              ],
              [
                "Publication",
                paper &&
                  (paperUrl ? (
                    <ExternalLink href={paperUrl}>{paper.title}</ExternalLink>
                  ) : (
                    paper.title
                  )),
              ],
              [
                "Tool",
                tool &&
                  (toolUrl ? <ExternalLink href={toolUrl}>{tool.name}</ExternalLink> : tool.name),
              ],
            ]}
          />
        </DetailSection>
      )}

      {news.tags && news.tags.length > 0 && (
        <DetailSection title="Tags">
          <TagList tags={news.tags} />
        </DetailSection>
      )}

      <ShareButton title={news.title} text={news.summary} />
    </DetailPage>
  );
}
