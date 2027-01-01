# lyfie.org

The home of the Lyfie open-source organisation. It is a static [Astro](https://astro.build) site served from a Cloudflare Worker's static assets at www.lyfie.org.

The design system is shared with [papyra.app](https://papyra.app): paper and ink neutrals, Marcellus, Sora and Roboto Mono, with Lyfie's sakura pink as the accent. All tokens live in `src/styles/tokens.css`.

## Quick start

```bash
pnpm install
pnpm dev          # http://localhost:4321
```

## Adding content

- **A project:** add `src/content/projects/<slug>.md`. The frontmatter schema is in `src/content.config.ts`. The project then appears on the home page (if `featured: true`), in `/projects/`, at `/projects/<slug>/`, in the footer and in `/llms.txt`. For unreleased work, set `status: planned` and `page: false`: it shows as an "In development" teaser with no page of its own. Add `repo` only if the code is public.
- **The big numbers:** a project is counted when it is released and names its `npm` package or `docker` image. `src/lib/numbers.js` reads npm, Docker Hub and GitHub; the build writes `/stats.json` and `worker/index.js` refreshes it at most hourly, so visitors' browsers never contact those services. Other Lyfie sites read the same file. If a source is unreachable, the last built value stays, and the build itself falls back to `src/data/stats.json`.
- **A changelog entry:** add `src/content/changelog/<date>-<slug>.md`.
- **A logo:** put it in `src/assets/logos/` and reference it from the project's frontmatter.
- **Product clips:** short MP4s with WebP posters live in `public/media/<project>/` and are listed, with plain-language captions, in `src/data/media.ts`. The first clip leads the project page; the rest fill its gallery, and the home page tiles pick one each. Convert a GIF with:
  `ffmpeg -i in.gif -vf "fps=24,scale=1280:-2:flags=lanczos,format=yuv420p" -c:v libx264 -crf 26 -movflags +faststart -an out.mp4`

## For search engines and AI assistants

Everything machine-readable is generated from the same content as the pages:

- `/llms.txt` and `/llms-full.txt` ([llmstxt.org](https://llmstxt.org)), plus `/projects/<slug>.md` for each project
- `/sitemap-index.xml` (HTML pages only, with priorities; `lastmod` comes from git history and is left out in a shallow clone) and `/changelog/rss.xml`
- schema.org JSON-LD: Organization, Person, WebSite, SoftwareApplication/SoftwareSourceCode, FAQPage, BreadcrumbList
- `public/robots.txt` welcomes search and AI crawlers by name

## Quality gates

`pnpm validate` runs everything CI runs:

| Command                              | Checks                                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `pnpm format` / `lint` / `typecheck` | Prettier, ESLint, `astro check`                                                                                      |
| `pnpm build`                         | Static build into `dist/`                                                                                            |
| `pnpm check:links`                   | Every internal link and `#fragment` in `dist/` resolves                                                              |
| `pnpm check:fonts`                   | No third-party font origin in the built HTML or CSS                                                                  |
| `pnpm cf:check`                      | `wrangler deploy --dry-run`                                                                                          |
| `pnpm smoke`                         | Serves `dist/` with `wrangler dev` (workerd) and checks the pages, assets, `_headers` and the 404                    |
| `pnpm check:layout`                  | No page scrolls horizontally at 320px or 1440px (Playwright; run `pnpm exec playwright install chromium` once first) |

Other scripts:

- `pnpm fonts`: re-downloads the self-hosted fonts.
- `pnpm og`: re-renders `public/og.png`.

## Deploy

Cloudflare Workers Builds is connected to this repository and deploys on push:

- `development` uploads a preview version, served at `development-lyfie-org.<subdomain>.workers.dev`.
- `main` deploys to production.

The build settings live in the Cloudflare dashboard, under the `lyfie-org` Worker. `.github/workflows/site.yml` runs the checks on both branches and does not deploy.
