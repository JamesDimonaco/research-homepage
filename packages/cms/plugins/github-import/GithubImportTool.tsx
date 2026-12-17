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
  Switch,
  Text,
  TextInput,
} from "@sanity/ui";
import {
  CheckmarkCircleIcon,
  DownloadIcon,
  SearchIcon,
  WarningOutlineIcon,
} from "@sanity/icons";
import { fillToolDraft } from "../tool-draft";
import {
  fetchUserRepos,
  flagExisting,
  parseGithubUsername,
  repoToTool,
  visibleRepos,
  type ExistingTool,
  type RepoRow,
} from "./github";
import { fetchPackages, packagesToAdd, type Packages } from "./packages";

const API_VERSION = "2024-06-10";

type Phase = "idle" | "fetching" | "review" | "importing" | "done";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function packageLabels(p: Packages = {}): string[] {
  return [
    ...(p.pypiPackage ? [`PyPI: ${p.pypiPackage}`] : []),
    ...(p.biocondaPackage ? [`Bioconda: ${p.biocondaPackage}`] : []),
  ];
}

export function GithubImportTool() {
  const client = useClient({ apiVersion: API_VERSION });

  const [usernameInput, setUsernameInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<RepoRow[]>([]);
  const [showForks, setShowForks] = useState(false);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [descriptions, setDescriptions] = useState<Record<number, string>>({});
  // Package names each repo would add: all found for a new Tool, only the
  // missing ones for a Tool already on the site.
  const [additions, setAdditions] = useState<Record<number, Packages>>({});
  const [lookupFailures, setLookupFailures] = useState(0);
  const [imported, setImported] = useState({ tools: 0, packages: 0 });

  // A repo already on the site can still be picked to add package names.
  const selectable = useCallback(
    (r: RepoRow) => !r.toolId || packageLabels(additions[r.id]).length > 0,
    [additions],
  );

  // Everything below works on the visible rows only, so a fork that is hidden
  // can never be imported unseen.
  const visible = useMemo(() => visibleRepos(rows, showForks), [rows, showForks]);
  const selectableCount = useMemo(
    () => visible.filter(selectable).length,
    [visible, selectable],
  );
  const toImport = useMemo(
    () => visible.filter((r) => selected[r.id] && selectable(r)),
    [visible, selected, selectable],
  );
  const selectedCount = toImport.length;
  const hiddenForkCount = rows.length - visibleRepos(rows, false).length;

  const handleFetch = useCallback(async () => {
    const username = parseGithubUsername(usernameInput);
    if (!username) {
      setError(
        "That doesn't look like a GitHub username (e.g. NickJD or https://github.com/NickJD).",
      );
      return;
    }

    setPhase("fetching");
    setError(null);
    setRows([]);
    setSelected({});
    setDescriptions({});
    setAdditions({});
    setLookupFailures(0);
    setImported({ tools: 0, packages: 0 });

    try {
      const repos = await fetchUserRepos(username);
      if (!repos.length) {
        setError(`${username} has no public repositories.`);
        setPhase("idle");
        return;
      }

      // "raw" so drafts count as on the site too. Content Release copies are
      // left out, because a field is only ever added to the draft. A fork's
      // package belongs to the repo it was forked from, so forks are not
      // looked up.
      const [tools, lookups] = await Promise.all([
        client.fetch<ExistingTool[]>(
          `*[_type == "tool" && !(_id in path("versions.**"))]{_id, githubLink, pypiPackage, biocondaPackage}`,
          {},
          { perspective: "raw" },
        ),
        Promise.all(
          repos.map((r) => (r.fork ? { packages: {}, failed: false } : fetchPackages(r))),
        ),
      ]);
      const flagged = flagExisting(repos, tools);

      const planned: Record<number, Packages> = {};
      flagged.forEach((r, i) => {
        const found = lookups[i]?.packages ?? {};
        planned[r.id] = r.toolId ? packagesToAdd(found, tools, r.toolId) : found;
      });

      // Pre-select everything that would change. Forks start unticked
      // because they start hidden.
      const preselect: Record<number, boolean> = {};
      for (const r of flagged) {
        preselect[r.id] = !r.fork && (!r.toolId || packageLabels(planned[r.id]).length > 0);
      }

      setRows(flagged);
      setAdditions(planned);
      setLookupFailures(lookups.filter((l) => l.failed).length);
      setSelected(preselect);
      setPhase("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("idle");
    }
  }, [usernameInput, client]);

  const toggle = useCallback((id: number) => {
    setSelected((s) => ({ ...s, [id]: !s[id] }));
  }, []);

  const setAll = useCallback(
    (value: boolean) => {
      const next: Record<number, boolean> = {};
      for (const r of visible) next[r.id] = value && selectable(r);
      setSelected(next);
    },
    [visible, selectable],
  );

  const handleImport = useCallback(async () => {
    if (!toImport.length) return;

    setPhase("importing");
    setError(null);
    const done = { tools: 0, packages: 0 };

    try {
      for (const r of toImport) {
        const packages = additions[r.id] ?? {};
        if (r.toolId) {
          await fillToolDraft(client, r.toolId, packages);
          done.packages += 1;
        } else {
          // `drafts.` id → an unpublished draft. createIfNotExists leaves a
          // draft from an earlier run untouched.
          await client.createIfNotExists(
            repoToTool(r, descriptions[r.id] ?? "", packages),
          );
          done.tools += 1;
        }
      }
      setImported(done);
      setPhase("done");
    } catch (err) {
      setError(
        `Saved ${plural(done.tools, "new Tool")} and updated ${plural(
          done.packages,
          "Tool",
        )} before an error: ${
          err instanceof Error ? err.message : "unknown"
        }. Safe to retry — duplicates are skipped.`,
      );
      setPhase("review");
    }
  }, [toImport, descriptions, additions, client]);

  const reviewing = phase === "review" || phase === "importing";
  const busy = phase === "fetching" || phase === "importing";

  return (
    <Flex direction="column" height="fill">
      {/* The Studio tool pane is fixed-height with overflow hidden, so the
          tool has to own its scroll region. Without this the list pushes the
          import button below the fold, out of reach. */}
      <Box flex={1} overflow="auto" paddingX={4} paddingTop={5} paddingBottom={4}>
        <Container width={2}>
          <Stack space={5}>
            <Stack space={3}>
              <Heading size={3}>Import tools from GitHub</Heading>
              <Text size={1} muted>
                <strong>Step 1.</strong> Enter a GitHub username and fetch its
                public repositories.
              </Text>
              <Text size={1} muted>
                <strong>Step 2.</strong> Tick the ones to add and press{" "}
                <strong>Import</strong>. Each becomes a <strong>draft</strong>{" "}
                Tool for you to review before publishing. Repositories already
                on the site are skipped.
              </Text>
              <Text size={1} muted>
                Packages on PyPI or Bioconda that link back to a repository are
                added too, so each Tool card shows how to install it. Tools
                already on the site get the package names they are missing,
                as a draft.
              </Text>
            </Stack>

            <Flex gap={2}>
              <Box flex={1}>
                <TextInput
                  icon={SearchIcon}
                  placeholder="NickJD  or  https://github.com/NickJD"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.currentTarget.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFetch()}
                  disabled={busy}
                />
              </Box>
              <Button
                text={phase === "fetching" ? "Fetching…" : "Fetch repositories"}
                tone="primary"
                icon={phase === "fetching" ? Spinner : SearchIcon}
                disabled={busy || !usernameInput}
                onClick={handleFetch}
              />
            </Flex>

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
                      Saved as drafts: {plural(imported.tools, "new Tool")},
                      package names added to {plural(imported.packages, "Tool")}.
                    </Text>
                    <Text size={1} muted>
                      Open the Tools list to review and publish them.
                    </Text>
                  </Stack>
                </Flex>
              </Card>
            )}

            {reviewing && lookupFailures > 0 && (
              <Card padding={3} radius={2} tone="caution" shadow={1}>
                <Text size={1}>
                  Could not check PyPI and Bioconda for{" "}
                  {plural(lookupFailures, "repository")}. You can add package
                  names on the Tool by hand.
                </Text>
              </Card>
            )}

            {reviewing && (
              <Stack space={3}>
                <Flex align="center" justify="space-between" gap={3}>
                  <Text size={1} muted>
                    {visible.length} repositor
                    {visible.length === 1 ? "y" : "ies"} · {selectableCount} new
                    · {selectedCount} selected
                  </Text>
                  <Inline space={3}>
                    <Flex as="label" align="center" gap={2}>
                      <Switch
                        checked={showForks}
                        onChange={(e) => setShowForks(e.currentTarget.checked)}
                        disabled={phase === "importing"}
                      />
                      <Text size={1}>Show forks ({hiddenForkCount})</Text>
                    </Flex>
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
                  {visible.map((r) => {
                    const canPick = selectable(r);
                    const labels = packageLabels(additions[r.id]);
                    return (
                      <Card
                        key={r.id}
                        padding={3}
                        radius={2}
                        shadow={1}
                        tone={canPick ? "default" : "transparent"}
                      >
                        <Flex gap={3} align="flex-start">
                          <Box paddingTop={1}>
                            <Checkbox
                              checked={!!selected[r.id] && canPick}
                              disabled={!canPick || phase === "importing"}
                              onChange={() => toggle(r.id)}
                            />
                          </Box>
                          <Stack space={2} flex={1}>
                            <Text size={1} weight="semibold">
                              {r.name}
                            </Text>
                            {(r.fork || r.toolId || labels.length > 0) && (
                              <Inline space={2}>
                                {r.fork && (
                                  <Badge tone="caution" fontSize={0}>
                                    fork
                                  </Badge>
                                )}
                                {r.toolId && (
                                  <Badge tone="default" fontSize={0}>
                                    already on site
                                  </Badge>
                                )}
                                {labels.map((label) => (
                                  <Badge key={label} tone="positive" fontSize={0}>
                                    {r.toolId ? `add ${label}` : label}
                                  </Badge>
                                ))}
                              </Inline>
                            )}
                            {r.description ? (
                              <Text size={1} muted>
                                {r.description}
                              </Text>
                            ) : (
                              !r.toolId && (
                                <TextInput
                                  fontSize={1}
                                  placeholder="No description on GitHub. Add one (optional)."
                                  value={descriptions[r.id] ?? ""}
                                  onChange={(e) => {
                                    const value = e.currentTarget.value;
                                    setDescriptions((d) => ({
                                      ...d,
                                      [r.id]: value,
                                    }));
                                  }}
                                  disabled={phase === "importing"}
                                />
                              )
                            )}
                            <Text size={0} muted>
                              {r.html_url}
                            </Text>
                          </Stack>
                        </Flex>
                      </Card>
                    );
                  })}
                </Stack>
              </Stack>
            )}
          </Stack>
        </Container>
      </Box>

      {/* Sticky action bar: the import button stays in view however long the
          list is. */}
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
