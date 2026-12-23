# research-homepage

Academic profile site builder. Turborepo + pnpm 9, Next.js 15 (App Router), React 19, Sanity v4 with an embedded Studio at `/studio`, Tailwind v4, shadcn/ui (radix-nova style, remixicon).
This is a consulting lead-gen play, not a SaaS. Onboarding is manual on purpose. Do not propose signup, auto-provisioning or multi-tenancy.

## Layout
- `apps/nicholas-dimonaco`: the live site (the only client so far).
- `apps/template`: copy this for a new researcher. Wire the factories, add root scripts.
- `apps/demo`: the marketing site. Own scripts, so it is easy to miss.
- `packages/`: `ui`, `cms` (schemas, Sanity factories, importers), `components`, `tailwind-config`, `typescript-config`.

## Commands
- `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`.
- Tests: `pnpm --filter @research-homepage/cms test` (vitest). It covers the SEO helpers and the pure mapping and dedupe code of the Studio importers.
- Per app: `pnpm dev:nicholas-dimonaco`, `pnpm dev:demo`, `pnpm dev:template` (same for `build:`). `pnpm sanity:dev` runs Studio for Nicholas.

## Where things live
- Identity lane: personal.
- Hosting: Vercel, team james-dimonacos-projects. Project `nicholas-dimonaco` (root `apps/nicholas-dimonaco`, nicholas.dimonaco.co.uk) and project `research-homepage-demo` (root `apps/demo`). Both deploy on push to `main`.
- CMS: Sanity project `e3p73cme`, dataset `production`. Studio deploys with `npx sanity deploy` from the app folder.
- Env, per app `.env`: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`, `NEXT_PUBLIC_SITE_URL`, optional `SANITY_API_TOKEN`, optional `NEXT_PUBLIC_POSTHOG_KEY`.
- Sanity wiring: each app calls `createSanityClient` and `createImageBuilder` from `@research-homepage/cms`, and `configureComponents({ urlForImage })` in `layout.tsx`. Header reads `siteName` from the `homePage` doc.
- Security helpers in `packages/cms/lib/security.ts`: JSON-LD goes through `serializeJsonLd`, external links through `safeUrl`.
- Plans, roadmap and tickets live in the vault: `Nextcloud/Notes/James/projects/research-homepage/`.

## Theming
- Each app owns its colours, radius and fonts in `app/globals.css` and `app/layout.tsx`. `packages/tailwind-config/globals.css` is the shared base and holds no literal colours.
- The shared base sets a contrast floor in `html:root`. It mixes `--muted-foreground`, `--border`, `--ring` and `--control` from the preset's foreground and background, so it overrides the preset's own values for those four. Secondary text stays at 7:1 under any preset.
- Public pages live in `app/(site)/`, which adds the skip link, header, `<main>` and footer. The root layout stays bare so `/studio` fills the screen.
- Detail pages render shared components from `packages/components/details`. App pages only fetch and pass the document.
- Apply a shadcn preset from inside the app folder: `npx shadcn@latest apply <code> --only theme,font -y`. Default preset is `b7kBsBkgr5` (Geist body, Instrument Sans headings, Geist Mono for years, DOIs and metadata). Details in README, "Theming a site".
- Shared components use semantic tokens only. No palette classes like `bg-blue-500`.
- `apps/demo` uses the same preset, plus one extra token (`--brand`) for green text in dark mode.
- Labs: the `teamMember` schema and `TeamList` are shared. Only `apps/template` has a `/team` route. The nav entry shows when a member exists.

## SEO
- The sitemap, empty-page `noindex` and Person JSON-LD come from `packages/cms/lib/seo.ts`. The share image comes from `packages/components/media/og-image.tsx`.
- A list page exports `generateMetadata` through `sectionMetadata(type, …)`. It is `noindex` and out of the sitemap until it has an entry.
- A new content type with a page needs a line in `SITE_SECTIONS`, and in `DETAIL_TYPES` if its entries have pages.
- Do not set `openGraph` on a page. It replaces the root's whole object and drops the share image.

## Scholar metrics
- Publication count comes from the ORCID public API (`fetchPublicationCountByOrcid`). It groups preprint and published versions.
- Citations, h-index, i10 and abstracts come from OpenAlex. Do not use OpenAlex `works_count`. It counts every preprint and dataset (49 against about 17).
- The importer is `packages/cms/plugins/orcid-import/`. It uses OpenAlex because Studio tools run in the browser, where ORCID OAuth would need a secret.
- Two more Studio importers sit beside it: `github-import` (repos to Tools, with PyPI and Bioconda package names) and `zenodo-import` (Zenodo datasets to Datasets, and software to Tools with a citable DOI, found by the `homePage` ORCID iD). Every importer creates drafts only, with an id built from the source id, and skips what is already on the site. Adding a field to an existing Tool goes on a draft copy through `fillToolDraft`, and never replaces a value.
- A package name is only offered when the researcher backs it. PyPI is only asked about the name in the package section of the repo's `pyproject.toml`, `setup.cfg` or `setup.py`. The PyPI package must be owned by an account or organisation named like the GitHub owner, and link to a repo of theirs. A Bioconda recipe must link to the same owner and list them as a maintainer. Links are free text anyone can copy. A matching account is harder to fake, but a squatter can still register the researcher's name on PyPI if they have no account there. Owner, not exact repo, because links carry typos: PhenGO's PyPI links point at `NickJD/PhenoGO`.
- Anaconda's API blocks browser requests, so the Bioconda lookup reads the recipe from `bioconda-recipes` on raw.githubusercontent.com. PyPI's JSON API allows them.
- The metrics strip shows only when the `homePage` doc has an `orcid` value.
- `homePage` has manual overrides (`citationsOverride`, `hIndexOverride`, `i10IndexOverride`, `publicationsOverride`, `metricsSourceLabel`) to pin Google Scholar numbers. Override wins over the live source.
- Unset Sanity fields come back as `null`, not `undefined`. Use `x || default`, not default parameters.
- DOI auto-fill (`packages/cms/plugins/doi-input/`) calls the same-origin `/api/doi` route. Keep that fetch relative.

## Gotchas
- James's brother pushes feature work straight to `origin/main`. Fetch and fast-forward before you start, then run `pnpm install`. Stale `node_modules` makes the dev server 500 on `PostHogProvider`.
- Work from a fresh worktree off `origin/main`. `feature/growth-sprint` and `feature/sales-ready` diverged long ago.
- Page code imports `@research-homepage/cms` only. Schemas and Studio tools live in `@research-homepage/cms/studio`, which only `sanity.config.ts` imports. A page that reaches Studio code ships 2 MB of Sanity to every visitor.
- `/studio` renders in the browser only (`Studio.tsx`, `ssr: false`). On the server, Sanity bundles jsdom, which crashes `next start`.
- Studio custom tools mount in a fixed-height `overflow: hidden` pane. Use `<Flex direction="column" height="fill">`, then a scrollable `<Box flex={1} overflow="auto">`, then a sticky footer `<Card>`. A plain `<Container>` clips.
- TODO: register a dedicated ORCID app instead of reusing myetal's credentials.
