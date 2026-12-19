# bilal-ahmed-abbas.github.io

The source for two things that live at [bilal-ahmed-abbas.github.io](https://bilal-ahmed-abbas.github.io/):

1. **The main site** — a personal portfolio and blog. Hand-written HTML, CSS
   and JavaScript with no build step: a Canvas-animated hero, live code-drawn
   exhibit previews, scroll reveals, self-hosted fonts and a matching blog.
2. **The showcase** — an interactive skills showcase under
   [`/showcase/`](https://bilal-ahmed-abbas.github.io/showcase/), built with
   Astro, TypeScript and Three.js.

## Live

| | |
|---|---|
| Main site | https://bilal-ahmed-abbas.github.io/ |
| Showcase | https://bilal-ahmed-abbas.github.io/showcase/ |
| Blog | https://bilal-ahmed-abbas.github.io/blog/ |
| Source | https://github.com/bilal-ahmed-abbas/bilal-ahmed-abbas.github.io |

## The showcase

Three working exhibits, each one running in the browser rather than describing
itself:

| Exhibit | What it is |
|---|---|
| [AGV](showcase/src/exhibits/agv/) | A faithful port of the neural network from my final-year project, trained live in a Web Worker and driving a Three.js model of the vehicle it was written for |
| [AI](showcase/src/exhibits/ai/) | The graphics card the local models run on, drawn in SVG, and a console that asks its own questions as you scroll and answers them on the same screen |
| [Private cloud](showcase/src/exhibits/infra/) | A 20U rack rendered in WebGL: networking at the top, compute and storage below it, empty rails in the middle, the UPS at the bottom |

There is also a [case study](showcase/src/content/case-studies/), a
[skills matrix](showcase/src/data/skills.ts) and a
[colophon](showcase/src/exhibits/build/) explaining how the site is built and
what it weighs.

See [`showcase/README.md`](showcase/README.md) for the detail.

## Layout

```
index.html          the main site
assets/             styles, scripts and fonts for the main site
images/             logos
blog/               the hand-written blog
showcase/           the showcase source (Astro)
.github/workflows/  the deploy workflow
```

## Working on it

The main site has no build step. Serve the repository root and open it:

```bash
python3 -m http.server 8000
```

The showcase does have one:

```bash
cd showcase
npm install
npm run dev        # http://localhost:4321/showcase/
npm run verify     # types, tests, build, base path, comments, HTML validation
```

To see exactly what will be published, assemble it the way the workflow does:

```bash
rm -rf _site && mkdir -p _site/showcase
cp -r assets images blog index.html robots.txt sitemap.xml favicon.svg 404.html _site/
cp -r showcase/dist/. _site/showcase/
python3 -m http.server 8899 --directory _site
```

## Publishing

Push to `main` and the deploy workflow builds the showcase, assembles the site
and publishes it to GitHub Pages. The repository's Pages source must be set to
**GitHub Actions** (Settings → Pages → Build and deployment → Source).

## Rules for the content

- **Nothing unverified goes on the page.** Draft content is not published: if a
  figure cannot be checked, it does not appear.
- **Exhibits demonstrate techniques with generic content.** No client markup,
  assets, internal screens or code.
- **Main site styling lives in `assets/css/site.css`** (with scripts in
  `assets/js/site.js`). The legacy template files `main.css`, `custom.css` and
  the jQuery scripts are no longer loaded by the homepage or blog; in
  particular, do not regenerate `main.css` from `assets/sass/`, which is out of
  sync with the compiled CSS.
- **Quote YAML values that contain a colon**, or the content schema will fail.

## Credits

The main site is built by hand, with **Inter Tight** and **Instrument Serif**
(SIL Open Font License) self-hosted under `assets/fonts/`, and originally
started from the [HTML5 UP Stellar](https://html5up.com/stellar/) template
(CC BY 3.0). The showcase uses [Astro](https://astro.build/),
[Three.js](https://threejs.org/) and nothing else at runtime.
