# Vikings Sport Club website

Static Astro site for Vikings Sport Club, Kampala. Work is in progress (Phase 1: design system).

## Local development

Requires Node 24 (see `.nvmrc`; Astro 7 needs 22.23.4 or later, even-numbered majors only).

```sh
npm install
npm run dev        # http://localhost:4321/style-guide/
npm run check      # astro check (types and templates)
npm run build      # static output in dist/
npm run preview    # serve dist/ locally
```

## Dependencies

| Package | Why |
| --- | --- |
| `astro` | Static site generator, content collections, image pipeline and fonts API. |
| `@astrojs/check` | Runs `astro check` in CI to type-check `.astro` files. |
| `typescript` | Peer of `@astrojs/check`; pinned to 6.x because 0.9.12 does not accept TypeScript 7. |

Fonts (Anton, Inter variable) are vendored as Latin-subset WOFF2 files in `src/assets/fonts/` with their OFL licences, so no font package is a dependency.

## Photos

Raw match photos stay out of git (`Memorial Cup 2026/` is ignored). Curated copies go in `src/assets/photos/`, downscaled to 2000 px on the long edge before committing.
