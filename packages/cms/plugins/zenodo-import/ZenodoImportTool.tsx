"use client";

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

const API_VERSION = "2024-06-10";

type Phase = "idle" | "fetching" | "review" | "importing" | "done";

export function ZenodoImportTool() {
  const client = useClient({ apiVersion: API_VERSION });

  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [missingOrcid, setMissingOrcid] = useState(false);
  const [datasets, setDatasets] = useState<ZenodoDataset[]>([]);
  const [softwareCount, setSoftwareCount] = useState(0);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [importedCount, setImportedCount] = useState(0);

  const selectableCount = useMemo(
    () => datasets.filter((d) => !d.alreadyExists).length,
    [datasets],
  );
  const selectedCount = useMemo(
    () =>
      datasets.filter((d) => selected[d.recordId] && !d.alreadyExists).length,
    [datasets, selected],
  );

  const handleFetch = useCallback(async () => {
    setPhase("fetching");
    setError(null);
    setMissingOrcid(false);
    setDatasets([]);
    setSoftwareCount(0);
    setSelected({});
    setImportedCount(0);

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
      setSoftwareCount(split.softwareCount);

      if (!split.datasets.length) {
        setError(`No datasets found on Zenodo for ORCID iD ${orcidId}.`);
        setPhase("idle");
        return;
      }

      // "raw" so drafts count as on the site too.
      const ids = split.datasets.map((d) => d.documentId);
      const [existingDois, existingIds] = await Promise.all([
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
      ]);
      const flagged = flagExisting(split.datasets, existingDois, existingIds);

      const preselect: Record<string, boolean> = {};
      for (const d of flagged) preselect[d.recordId] = !d.alreadyExists;

      setDatasets(flagged);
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
      for (const d of datasets) next[d.recordId] = value && !d.alreadyExists;
      setSelected(next);
    },
    [datasets],
  );

  const handleImport = useCallback(async () => {
    const toImport = datasets.filter(
      (d) => selected[d.recordId] && !d.alreadyExists,
    );
    if (!toImport.length) return;

    setPhase("importing");
    setError(null);
    let created = 0;

    try {
      for (const d of toImport) {
        // The id comes from the Zenodo concept record, so a repeat run cannot
        // make a second draft of the same dataset.
        await client.createIfNotExists(toDatasetDocument(d));
        created += 1;
      }
      setImportedCount(created);
      setPhase("done");
    } catch (err) {
      setError(
        `Imported ${created} before an error: ${
          err instanceof Error ? err.message : "unknown"
        }. Safe to retry. Duplicates are skipped.`,
      );
      setPhase("review");
    }
  }, [datasets, selected, client]);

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
              <Heading size={3}>Import datasets from Zenodo</Heading>
              <Text size={1} muted>
                <strong>Step 1.</strong> Find the Zenodo datasets listed under
                the ORCID iD on your Home Page.
              </Text>
              <Text size={1} muted>
                <strong>Step 2.</strong> Tick the ones to add and press{" "}
                <strong>Import</strong>. Each becomes a <strong>draft</strong>{" "}
                for you to review. Anything already on the site is skipped.
              </Text>
            </Stack>

            <Box>
              <Button
                text={phase === "fetching" ? "Searching…" : "Find my datasets"}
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
                      Imported {importedCount} dataset
                      {importedCount === 1 ? "" : "s"} as drafts.
                    </Text>
                    <Text size={1} muted>
                      Open the Datasets list to review them. Each draft needs a
                      data type before you can publish it.
                    </Text>
                  </Stack>
                </Flex>
              </Card>
            )}

            {reviewing && (
              <Stack space={3}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Text size={1} muted>
                    {datasets.length} dataset{datasets.length === 1 ? "" : "s"}{" "}
                    · {selectableCount} new · {selectedCount} selected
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

                <Stack space={2}>
                  {datasets.map((d) => (
                    <Card
                      key={d.recordId}
                      padding={3}
                      radius={2}
                      shadow={1}
                      tone={d.alreadyExists ? "transparent" : "default"}
                    >
                      <Flex gap={3} align="flex-start">
                        <Box paddingTop={1}>
                          <Checkbox
                            checked={!!selected[d.recordId] && !d.alreadyExists}
                            disabled={d.alreadyExists || phase === "importing"}
                            onChange={() => toggle(d.recordId)}
                          />
                        </Box>
                        <Stack space={2} flex={1}>
                          <Text size={1} weight="semibold">
                            {d.title}
                          </Text>
                          <Inline space={2}>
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
                            {d.alreadyExists && (
                              <Badge tone="default" fontSize={0}>
                                already on site
                              </Badge>
                            )}
                          </Inline>
                          {d.doi && (
                            <Text size={0} muted>
                              doi:{d.doi}
                            </Text>
                          )}
                        </Stack>
                      </Flex>
                    </Card>
                  ))}
                </Stack>
              </Stack>
            )}

            {softwareCount > 0 && phase !== "fetching" && (
              <Text size={1} muted>
                {softwareCount} software record
                {softwareCount === 1 ? " was" : "s were"} left out.
              </Text>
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
