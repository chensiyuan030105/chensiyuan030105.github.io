# Siyuan Chen — academic homepage

The homepage combines a short introduction, an interactive particle signature and seven selected publications. The same list is accessible at /publications/ for direct links. The /about/ page has a longer bio and three updates. The /demos/ route opens the pigment playground.

## Local preview

Use Node.js 20 or newer.

```sh
npm ci
npm run build
npm run check
npm run preview
```

Open http://127.0.0.1:4173/ and rebuild after editing. The GitHub Pages workflow runs the build and checks before deploying the generated _site directory.

## Content

- _bibliography/papers.bib holds the source records. Only entries marked selected={true} appear on the website. Keep author order, equal contribution and corresponding author fields here.
- _data/demos.yml sets the presentation order, venues, figure descriptions, posters and optional videos by paper_id. The build copies only the media used by selected papers.
- _data/news.yml stores updates. On About, the three most recent entries with a selected paper_id are shown in file order.
- assets/pdf/cv.pdf is the public CV. Refresh it when the shortlist changes. The build adds a version to the download link, and the check compares its arXiv links with the selected bibliography.
- studio/selected.html is shared by the home and publication pages. Links to the media work without JavaScript. On desktop, hovering or focusing a figure plays a silent preview. Clicking opens a larger player or the full figure.
- scripts/check.mjs verifies the expected selection and its order, paper links, media, hidden works, anchors, routes and browser modules. Update the expected IDs there when intentionally changing the selection.

## Visitor map

The production site uses the [Stats4U image counter](https://www.stats4u.net/en/maps). The homepage displays a world map with estimated city locations. Other pages show a small counter with the same public ID. Opening the [public report](https://www.stats4u.net/live/2989780291) shows page views and the sum of daily visitors. The counter is set to Asia/Shanghai and excludes recognised bots. Keep the private management link outside this repository.

The embed stays in an inert template on previews, with Do Not Track or Global Privacy Control, or after opting out via Visitor privacy. The fallback is a local dotted land mask made from [Natural Earth 1:110m land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/), with no visitor data. See the [counter privacy information](https://www.stats4u.net/en/privacy-embed).

## Optional Umami analytics

To connect a private Umami Cloud dashboard, add chensiyuan030105.github.io in Umami and set the GitHub Actions repository variable UMAMI_WEBSITE_ID to its public website UUID. Use the website ID only. Account credentials and API keys should stay outside the build. Rebuild and verify the dashboard after deployment. Remove the variable and rebuild to disable collection.

Umami runs only on the production domain, excludes page query parameters and fragments, and respects the browser's Do Not Track setting. Events include CV, Paper, Project, Code, Publisher and Preview. Research events include the bibliography key as work. Location in the dashboard is an estimate. The site never requests browser geolocation or assigns personal identifiers.

## Visuals and sources

The homepage canvas draws a vortex that resolves into SIYUAN CHEN. It can be paused and replayed. Motion stops offscreen. The playground uses a separate JavaScript stable-fluids solver with semi-Lagrangian advection, pressure projection and vorticity confinement, inspired by [Taichi](https://github.com/taichi-dev/taichi/blob/master/python/taichi/examples/simulation/stable_fluid.py). Use pointer input or arrow keys and Space to inject pigment.

- Fast Subspace uses the original dmd.png and a reference/DMD comparison from the authors’ [video](https://www.dgp.toronto.edu/projects/dmd/) at 01:00–01:07.
- Gauss–Seidel uses the original ICLR2026gsproj.gif, converted to MP4.
- Protein-TetSphere uses the authors’ ligand_classification.gif.
- Closing Trajectories uses the local closing-trajectories.gif at its original duration.
- WorldParticle uses [the project’s lighthouse simulation](https://worldparticle.github.io/WorldParticle_Web/assets/videos/hero-fluid.gif).
- PRIO uses [the project’s bedroom simulation](https://alessange.github.io/prio/assets/scene/bedroom.mp4).
- The SHINE schematic is Figure 11 of [the paper](https://arxiv.org/abs/2503.01597). See _data/thumbnail_sources.yml for the original figure reference.

The site serves Linux Biolinum locally. Its license and font exception are in assets/studio/fonts. The original site license and credits for legacy work are in LICENSE. The older Jekyll files are retained as source material outside the deployed site.
