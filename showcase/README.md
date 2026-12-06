# Showcase

> This source now lives in the main repository, at
> `bilal-ahmed-abbas.github.io/showcase/`, and is built and published by that
> repository's deploy workflow. The copy in this folder is a development
> snapshot; the canonical one is `showcase/` in the main repository.

A static skill showcase built around three working 3D exhibits: a neural
network from a final-year project driving a model of the vehicle it was written
for, a content migration pipeline with an AI triage step and human review, and an
API platform with a CMS migration.

Built with Astro, TypeScript, Three.js and hand-written CSS. No UI framework, no
CSS framework, no third-party requests at runtime.

Served from `https://bilal-ahmed-abbas.github.io/showcase/`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local development server |
| `npm run check` | Type-checks templates and scripts with `astro check` |
| `npm run test` | Unit tests for the neural-network port |
| `npm run build` | Builds to `dist/`, then writes `dist/build-report.json` |
| `npm run check:base` | Fails if the output contains a root-absolute URL outside the site base |
| `npm run validate:html` | Validates every generated page |
| `npm run verify` | All of the above, in order |
| `npm run lhci` | Lighthouse CI against a preview server |

## Layout

```
src/
  components/        shared UI: header, footer, exhibit shell, cards
  content/           case studies as Markdown with a validated schema
  data/              exhibit catalogue, skills matrix, site constants, budgets
  exhibits/<slug>/   one directory per exhibit: Demo, Notes, styles, scripts
  layouts/           the page shell
  lib/               framework-free code, including the AGV network port
  pages/             routes
  scripts/           small page scripts (navigation, skills filter)
  styles/            tokens, base, layout and component styles
scripts/             build report and base-path check
tests/               unit tests
```

## The sub-path rule

The site is served from `/showcase/`. Every internal URL is built with `url()`
from `src/lib/urls.ts`:

```ts
import { url } from '../lib/urls';
<a href={url('exhibits/agv/')}>…</a>
```

Never write a leading-slash path by hand. `npm run check:base` scans the built
HTML and fails the build if one slips through, including links inside Markdown
content.

## Adding an exhibit

1. Create `src/exhibits/<slug>/` with `<Slug>Demo.astro`, `<Slug>Notes.astro`,
   `<slug>.css` and any scripts.
2. Add an entry to `src/data/exhibits.ts`.
3. Register the two components in `src/pages/exhibits/[slug].astro`.
4. Run `npm run verify`.

The demo renders into the exhibit shell's `demo` slot and should wrap its
content in `<div class="demo">`. The notes render into the default slot, with
an optional `<Fragment slot="aside">` for supporting cards.

## Adding or editing a case study

Case studies are Markdown in `src/content/case-studies/` with frontmatter
validated by `src/content.config.ts`.

Two rules matter:

- **Nothing unverified is presented as fact.** Every evidence item carries its
  own `status`. Items marked `draft` render with a visible marker, and a page
  whose `status` is `draft` lists what is still outstanding.
- **Quote values that contain a colon.** YAML treats `Key: value` inside a list
  item as a mapping and the build will fail with a schema error.

## Content constraints

The exhibits demonstrate techniques with generic, purpose-built content. They
do not reproduce client markup, assets, internal screens or code. Client names
and logos appear only in case studies, to identify the work.

## Budgets

`src/data/budgets.json` holds the byte budgets. Lighthouse assertions live in
`lighthouserc.json`. The Build exhibit shows the measured sizes of the build
that produced the page.

## Deployment

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages on a push to
`main`. The repository's Pages source must be set to **GitHub Actions**.

If the repository is not named `showcase`, update `SITE.repo` in
`src/data/site.ts` so the source links point at the right place.
