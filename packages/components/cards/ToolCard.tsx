import Image from "next/image";
import { RiArrowRightUpLine, RiFileCopyLine, RiGithubFill } from "@remixicon/react";
import { Button, Card, CardContent, cn } from "@research-homepage/ui";
import {
  isBiocondaName,
  isPypiName,
  normaliseDoi,
  safeUrl,
  type Tool,
} from "@research-homepage/cms";
import { getUrlForImage } from "../config";
import { ExternalLink } from "../details/DetailPage";
import CopyButton from "../media/CopyButton";

function InstallCommand({ command }: { command: string }) {
  return (
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 rounded-md bg-muted px-2 py-1 font-mono">{command}</code>
      <CopyButton
        text={command}
        label={
          <span className="inline-flex items-center gap-1">
            <RiFileCopyLine aria-hidden="true" />
            Copy<span className="sr-only">: {command}</span>
          </span>
        }
        copiedLabel="Copied"
      />
    </div>
  );
}

export default function ToolCard({ tool }: { tool: Tool }) {
  const imageUrl = tool.image ? getUrlForImage()(tool.image) : null;
  const href = safeUrl(tool.githubLink);
  const onGithub = href?.includes("github.com");
  const doi = normaliseDoi(tool.doi);
  // Checked again here because visitors paste these commands into a shell, and
  // a document written through the API skips Studio validation.
  const pypi = tool.pypiPackage && isPypiName(tool.pypiPackage) ? tool.pypiPackage : null;
  const bioconda =
    tool.biocondaPackage && isBiocondaName(tool.biocondaPackage) ? tool.biocondaPackage : null;

  return (
    <Card className={cn("h-full", imageUrl && "pt-0")}>
      {imageUrl && (
        // Logos are drawn for a light page, so the frame stays light in dark mode too.
        <div className="relative aspect-[2/1] border-b bg-white">
          <Image
            src={imageUrl}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 24rem"
            className="object-contain p-2"
          />
        </div>
      )}
      <CardContent className="flex flex-1 flex-col gap-3">
        <h2 className="text-lg leading-snug font-semibold">{tool.name}</h2>
        {tool.description && <p className="leading-relaxed">{tool.description}</p>}
        {doi && (
          <p className="text-sm text-muted-foreground">
            Cite as{" "}
            <ExternalLink href={`https://doi.org/${doi}`}>
              <span className="font-mono">doi:{doi}</span>
            </ExternalLink>
          </p>
        )}
        {(pypi || bioconda) && (
          <div className="flex flex-col gap-1.5 text-sm">
            <p className="text-muted-foreground">
              Install from{" "}
              {pypi && <ExternalLink href={`https://pypi.org/project/${pypi}/`}>PyPI</ExternalLink>}
              {pypi && bioconda && " or "}
              {bioconda && (
                <ExternalLink href={`https://bioconda.github.io/recipes/${bioconda}/README.html`}>
                  Bioconda
                </ExternalLink>
              )}
            </p>
            {pypi && <InstallCommand command={`pip install ${pypi}`} />}
            {/* conda-forge first for dependencies, as Bioconda's setup guide orders the
                channels. "bioconda::" pins the package itself to the recipe that was
                checked, so a namesake on conda-forge is never installed. */}
            {bioconda && (
              <InstallCommand
                command={`conda install -c conda-forge -c bioconda bioconda::${bioconda}`}
              />
            )}
          </div>
        )}
        {href && (
          <div className="mt-auto pt-2">
            <Button asChild variant="outline" size="lg">
              <a href={href} target="_blank" rel="noopener noreferrer">
                {onGithub && <RiGithubFill aria-hidden="true" />}
                {tool.linkButtonText || "View on GitHub"}
                <span className="sr-only">: {tool.name} (opens in a new tab)</span>
                <RiArrowRightUpLine aria-hidden="true" />
              </a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
