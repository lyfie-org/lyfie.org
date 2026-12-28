// @ts-check
import { execFileSync } from "node:child_process";
import { defineConfig } from "astro/config";
import sitemap, { ChangeFreqEnum } from "@astrojs/sitemap";

const git = (args = [""]) =>
  execFileSync("git", ["--literal-pathspecs", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"]
  }).trim();

const PAGE_SOURCES = new Map(
  Object.entries({
    "/": ["src/pages/index.astro", "src/data", "src/content"],
    "/projects/": ["src/pages/projects/index.astro", "src/content/projects"],
    "/changelog/": ["src/pages/changelog/index.astro", "src/content/changelog"],
    "/manifesto/": ["src/pages/manifesto.astro"],
    "/contribute/": ["src/pages/contribute.astro", "src/content/projects"]
  })
);

function lastModified(path = "") {
  const slug = path.match(/^\/projects\/([^/]+)\/$/)?.[1];
  const sources = slug
    ? [
        "src/pages/projects/[slug].astro",
        `src/content/projects/${slug}.md`,
        "src/data/media.ts"
      ]
    : PAGE_SOURCES.get(path);
  if (!sources) return undefined;
  try {
    if (git(["rev-parse", "--is-shallow-repository"]) === "true") return undefined;
    const date = git(["log", "-1", "--format=%cI", "--", ...sources]);
    return date ? new Date(date).toISOString() : undefined;
  } catch {
    return undefined;
  }
}

export default defineConfig({
  site: "https://www.lyfie.org",
  // Fully static: every page is prebuilt HTML served from Cloudflare's edge as
  // Worker static assets. Nothing on this site needs a server.
  output: "static",
  integrations: [
    sitemap({
      // HTML pages only: the 404 and the plain-text twins (/llms.txt,
      // /projects/*.md, the RSS feed) are linked from the pages themselves.
      filter: (page) => !/\/404\/?$|\.(txt|md|xml)\/?$/.test(page),
      // Home and products first.
      serialize: (item) => {
        const path = new URL(item.url).pathname;
        const priority =
          path === "/"
            ? 1
            : path.startsWith("/projects/")
              ? 0.9
              : path === "/changelog/"
                ? 0.6
                : 0.7;
        return {
          ...item,
          lastmod: lastModified(path),
          changefreq:
            path === "/changelog/" ? ChangeFreqEnum.WEEKLY : ChangeFreqEnum.MONTHLY,
          priority
        };
      }
    })
  ],
  devToolbar: { enabled: false },
  build: { format: "directory" },
  vite: {
    build: {
      // Keep chunks whole; a site this small gains nothing from dozens of requests.
      assetsInlineLimit: 2048
    }
  }
});
