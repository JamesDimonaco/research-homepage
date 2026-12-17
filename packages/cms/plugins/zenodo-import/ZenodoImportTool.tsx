import React, { useCallback, useMemo, useState } from "react";
import { useClient } from "sanity";
import {
  Badge,
  Box,
  Button,
  Card,
  Checkbox,
  Container,
  Flex,
  Heading,
  Inline,
  Spinner,
  Stack,
  Text,
} from "@sanity/ui";
import {
  CheckmarkCircleIcon,
  DownloadIcon,
  SearchIcon,
  WarningOutlineIcon,
} from "@sanity/icons";
import { normaliseOrcid } from "../orcid-import/openalex";
import {
  fetchZenodoRecords,
  flagExisting,
  splitRecords,
  toDatasetDocument,
  type ZenodoDataset,
} from "./zenodo";
import {
  draftCopy,
  mapSoftware,
  planSoftware,
  softwareToTool,
  type ExistingTool,
  type StoredDocument,
  type ZenodoSoftware,
} from "./software";

const API_VERSION = "2024-06-10";

type Phase = "idle" | "fetching" | "review" | "importing" | "done";

interface Imported {
  datasets: number;
  tools: number;
  dois: number;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function ZenodoImportTool() {
  const client = useClient({ apiVersion: API_VERSION });

  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [missingOrcid, setMissingOrcid] = useState(false);
  const [datasets, setDatasets] = useState<ZenodoDataset[]>([]);
  const [software, setSoftware] = useState<ZenodoSoftware[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [imported, setImported] = useState<Imported>({
    datasets: 0,
    tools: 0,
    dois: 0,
  });

  const newDatasets = useMemo(
    () => datasets.filter((d) => !d.alreadyExists),
    [datasets],
  );
  const newSoftware = useMemo(
    () => software.filter((s) => s.plan.kind !== "on-site"),
    [software],
  );
  const selectableCount = newDatasets.length + newSoftware.length;
  const selectedCount = useMemo(
    () =>
      [...newDatasets, ...newSoftware].filter((r) => selected[r.recordId])
        .length,
    [newDatasets, newSoftware, selected],
  );

  const handleFetch = useCallback(async () => {
    setPhase("fetching");
    setError(null);
    setMissingOrcid(false);
    setDatasets([]);
    setSoftware([]);
    setSelected({});
    setImported({ datasets: 0, tools: 0, dois: 0 });

    try {
      const stored: string | null = await client.fetch(
        `*[_type == "homePage"] | order(_updatedAt desc)[0].orcid`,
      );
      const orcidId = stored ? normaliseOrcid(stored) : null;
      if (!orcidId) {
        setMissingOrcid(true);
        setPhase("idle");
        return;
      }

      const split = splitRecords(await fetchZenodoRecords(orcidId));
      const mappedSoftware = split.software
        .map(mapSoftware)
        .filter((s): s is ZenodoSoftware => s !== null);
      if (!split.datasets.length && !mappedSoftware.length) {
        setError(
          `No datasets or software found on Zenodo for ORCID iD ${orcidId}.`,
        );
        setPhase("idle");
        return;
      }

      // "raw" so drafts count as on the site too.
      const ids = split.datasets.map((d) => d.documentId);
      const [existingDois, existingIds, tools] = await Promise.all([
        client.fetch<string[]>(
          `*[_type == "dataset" && defined(doi)].doi`,
          {},
          { perspective: "raw" },
        ),
        client.fetch<string[]>(
          `*[_id in $ids]._id`,
          { ids: ids.flatMap((id) => [id, `drafts.${id}`]) },
          { perspective: "raw" },
        ),
        client.fetch<ExistingTool[]>(
          `*[_type == "tool"]{_id, name, githubLink, doi}`,
          {},
          { perspective: "raw" },
        ),
      ]);
      const flagged = flagExisting(split.datasets, existingDois, existingIds);
      const planned = planSoftware(mappedSoftware, tools);

      // A new Tool needs a judgement call: much software on Zenodo is
      // analysis code, not a tool. Adding a DOI to a matching Tool is safe.
      const preselect: Record<string, boolean> = {};
      for (const d of flagged) preselect[d.recordId] = !d.alreadyExists;
      for (const s of planned) preselect[s.recordId] = s.plan.kind === "add-doi";

      setDatasets(flagged);
      setSoftware(planned);
      setSelected(preselect);
      setPhase("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("idle");
    }
  }, [client]);

  const toggle = useCallback((recordId: string) => {
    setSelected((s) => ({ ...s, [recordId]: !s[recordId] }));
  }, []);

  const setAll = useCallback(
    (value: boolean) => {
      const next: Record<string, boolean> = {};
      for (const r of [...newDatasets, ...newSoftware]) next[r.recordId] = value;
      setSelected(next);
    },
    [newDatasets, newSoftware],
  );

  const handleImport = useCallback(async () => {
    const datasetsToImport = newDatasets.filter((d) => selected[d.recordId]);
    const softwareToImport = newSoftware.filter((s) => selected[s.recordId]);
    if (!datasetsToImport.length && !softwareToImport.length) return;

    setPhase("importing");
    setError(null);
    const done: Imported = { datasets: 0, tools: 0, dois: 0 };

    try {
      // Ids come from the Zenodo concept record, so a repeat run cannot make
      // a second draft of the same dataset or Tool.
      for (const d of datasetsToImport) {
        await client.createIfNotExists(toDatasetDocument(d));
        done.datasets += 1;
      }
      for (const s of softwareToImport) {
        if (s.plan.kind === "new") {
          await client.createIfNotExists(softwareToTool(s));
          done.tools += 1;
        } else if (s.plan.kind === "add-doi") {
          const { toolId } = s.plan;
          const draftId = `drafts.${toolId}`;
          const published = await client.fetch<StoredDocument | null>(
            `*[_id == $id][0]`,
            { id: toolId },
            { perspective: "raw" },
          );
          // The DOI goes on a draft, so the live Tool only changes when the
          // researcher publishes. An existing draft keeps its other edits.
          const tx = client.transaction();
          if (published) tx.createIfNotExists(draftCopy(published));
          await tx
            .patch(draftId, (p) => p.setIfMissing({ doi: s.doi }))
            .commit();
          done.dois += 1;
        }
      }
      setImported(done);
      setPhase("done");
    } catch (err) {
      const soFar = [
        plural(done.datasets, "dataset"),
        plural(done.tools, "Tool"),
        plural(done.dois, "DOI"),
      ].join(", ");
      setError(
        `Imported ${soFar} before an error: ${
          err instanceof Error ? err.message : "unknown"
        }. Safe to retry. Duplicates are skipped.`,
      );
      setPhase("review");
    }
  }, [newDatasets, newSoftware, selected, client]);

  const busy = phase === "fetching" || phase === "importing";
  const reviewing = phase === "review" || phase === "importing";

  return (
    <Flex direction="column" height="fill">
      {/* The Studio tool pane is fixed-height with overflow hidden, so the
          tool owns its scroll region. Without it the import button falls
          below the fold and cannot be reached. */}
      <Box flex={1} overflow="auto" paddingX={4} paddingTop={5} paddingBottom={4}>
        <Container width={2}>
          <Stack space={5}>
            <Stack space={3}>
              <Heading size={3}>Import from Zenodo</Heading>
              <Text size={1} muted>
                <strong>Step 1.</strong> Find the Zenodo datasets and software
                listed under the ORCID iD on your Home Page.
              </Text>
              <Text size={1} muted>
                <strong>Step 2.</strong> Tick the ones to add and press{" "}
                <strong>Import</strong>. Each becomes a <strong>draft</strong>{" "}
                for you to review. Anything already on the site is skipped.
              </Text>
            </Stack>

            <Box>
              <Button
                text={phase === "fetching" ? "Searching…" : "Find my records"}
                tone="primary"
                icon={phase === "fetching" ? Spinner : SearchIcon}
                disabled={busy}
                onClick={handleFetch}
              />
            </Box>

            {missingOrcid && (
              <Card padding={3} radius={2} tone="caution" shadow={1}>
                <Text size={1}>
                  No ORCID iD is set yet. Add it on the Home Page, or use the
                  Import from ORCID tool, then come back here.
                </Text>
              </Card>
            )}

            {error && (
              <Card padding={3} radius={2} tone="critical" shadow={1}>
                <Flex align="center" gap={2}>
                  <Text size={1}>
                    <WarningOutlineIcon />
                  </Text>
                  <Text size={1}>{error}</Text>
                </Flex>
              </Card>
            )}

            {phase === "done" && (
              <Card padding={4} radius={2} tone="positive" shadow={1}>
                <Flex align="center" gap={3}>
                  <Text size={3}>
                    <CheckmarkCircleIcon />
                  </Text>
                  <Stack space={2}>
                    <Text size={2} weight="semibold">
                      Saved as drafts: {plural(imported.datasets, "dataset")},{" "}
                      {plural(imported.tools, "new Tool")},{" "}
                      {plural(imported.dois, "DOI")} added to Tools.
                    </Text>
                    <Text size={1} muted>
                      Review them in the Datasets and Tools lists. Each dataset
                      needs a data type before you can publish it.
                    </Text>
                  </Stack>
                </Flex>
              </Card>
            )}

            {reviewing && (
              <Flex align="center" justify="space-between" gap={3}>
                <Text size={1} muted>
                  {selectableCount} new · {selectedCount} selected
                </Text>
                <Inline space={2}>
                  <Button
                    mode="ghost"
                    fontSize={1}
                    text="Select all new"
                    onClick={() => setAll(true)}
                    disabled={phase === "importing"}
                  />
                  <Button
                    mode="ghost"
                    fontSize={1}
                    text="Clear"
                    onClick={() => setAll(false)}
                    disabled={phase === "importing"}
                  />
                </Inline>
              </Flex>
            )}

            {reviewing && datasets.length > 0 && (
              <Stack space={3}>
                <Heading as="h2" size={1}>
                  {plural(datasets.length, "dataset")}
                </Heading>
                <Stack space={2}>
                  {datasets.map((d) => (
                    <RecordRow
                      key={d.recordId}
                      title={d.title}
                      onSite={d.alreadyExists}
                      checked={!!selected[d.recordId]}
                      disabled={phase === "importing"}
                      onToggle={() => toggle(d.recordId)}
                      doi={d.doi}
                    >
                      {d.releaseDate && (
                        <Badge tone="primary" fontSize={0}>
                          {d.releaseDate.slice(0, 4)}
                        </Badge>
                      )}
                      {d.version && (
                        <Badge tone="default" fontSize={0}>
                          v{d.version.replace(/^v/i, "")}
                        </Badge>
                      )}
                      {d.license ? (
                        <Badge tone="positive" fontSize={0}>
                          {d.license}
                        </Badge>
                      ) : (
                        <Badge tone="caution" fontSize={0}>
                          {d.zenodoLicenseId
                            ? `licence not mapped: ${d.zenodoLicenseId}`
                            : "no licence on Zenodo"}
                        </Badge>
                      )}
                    </RecordRow>
                  ))}
                </Stack>
              </Stack>
            )}

            {reviewing && software.length > 0 && (
              <Stack space={3}>
                <Heading as="h2" size={1}>
                  {plural(software.length, "software record")}
                </Heading>
                <Text size={1} muted>
                  Each becomes a Tool that shows its DOI, so visitors can cite
                  it. If a Tool already links to the same GitHub repo, the DOI
                  is added to that Tool instead.
                </Text>
                <Stack space={2}>
                  {software.map((s) => (
                    <RecordRow
                      key={s.recordId}
                      title={s.name}
                      onSite={s.plan.kind === "on-site"}
                      checked={!!selected[s.recordId]}
                      disabled={phase === "importing"}
                      onToggle={() => toggle(s.recordId)}
                      doi={s.doi}
                    >
                      {s.plan.kind === "new" && (
                        <Badge tone="primary" fontSize={0}>
                          new Tool
                        </Badge>
                      )}
                      {s.plan.kind === "add-doi" && (
                        <Badge tone="positive" fontSize={0}>
                          adds DOI to {s.plan.toolName}
                        </Badge>
                      )}
                      {s.githubLink && (
                        <Badge tone="default" fontSize={0}>
                          {s.githubLink.replace(/^https:\/\/github\.com\//, "")}
                        </Badge>
                      )}
                    </RecordRow>
                  ))}
                </Stack>
              </Stack>
            )}
          </Stack>
        </Container>
      </Box>

      {reviewing && (
        <Card borderTop paddingX={4} paddingY={3} tone="default">
          <Container width={2}>
            <Flex align="center" justify="space-between" gap={3}>
              <Text size={1} muted>
                {selectedCount} of {selectableCount} selected
              </Text>
              <Button
                text={
                  phase === "importing"
                    ? "Importing…"
                    : `Import ${selectedCount} as draft${
                        selectedCount === 1 ? "" : "s"
                      }`
                }
                tone="primary"
                icon={phase === "importing" ? Spinner : DownloadIcon}
                disabled={phase === "importing" || selectedCount === 0}
                onClick={handleImport}
              />
            </Flex>
          </Container>
        </Card>
      )}
    </Flex>
  );
}

function RecordRow({
  title,
  onSite,
  checked,
  disabled,
  onToggle,
  doi,
  children,
}: {
  title: string;
  onSite: boolean;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
  doi?: string;
  children: React.ReactNode;
}) {
  return (
    <Card padding={3} radius={2} shadow={1} tone={onSite ? "transparent" : "default"}>
      <Flex gap={3} align="flex-start">
        <Box paddingTop={1}>
          <Checkbox
            checked={checked && !onSite}
            disabled={onSite || disabled}
            onChange={onToggle}
          />
        </Box>
        <Stack space={2} flex={1}>
          <Text size={1} weight="semibold">
            {title}
          </Text>
          <Inline space={2}>
            {children}
            {onSite && (
              <Badge tone="default" fontSize={0}>
                already on site
              </Badge>
            )}
          </Inline>
          {doi && (
            <Text size={0} muted>
              doi:{doi}
            </Text>
          )}
        </Stack>
      </Flex>
    </Card>
  );
}
