const DAY = 86_400_000;
const HEADERS = { Accept: "application/json", "User-Agent": "lyfie.org stats" };

export const METRICS = [
  "npmDownloads",
  "npmLastMonth",
  "dockerPulls",
  "stars",
  "releases"
];

export function shortCount(n) {
  if (n >= 10_000) return `${Math.floor(n / 1000).toLocaleString("en-GB")}k+`;
  if (n >= 1_000) return `${(Math.floor(n / 100) * 100).toLocaleString("en-GB")}+`;
  return n.toLocaleString("en-GB");
}

async function json(url) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).hostname}`);
  return res.json();
}

const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);

const npmPoint = async (pkg, range) =>
  (await json(`https://api.npmjs.org/downloads/point/${range}/${pkg}`)).downloads;

let registry;
const npmRegistry = (pkg) =>
  (registry ??= new Map()).get(pkg) ??
  registry.set(pkg, json(`https://registry.npmjs.org/${pkg}`)).get(pkg);

async function npmAllTime(pkg) {
  const created = Date.parse((await npmRegistry(pkg)).time.created);
  const ranges = [];
  for (let from = created; from <= Date.now(); from += 365 * DAY) {
    const to = Math.min(from + 364 * DAY, Date.now());
    ranges.push(`${isoDay(from)}:${isoDay(to)}`);
  }
  const totals = await Promise.all(ranges.map((range) => npmPoint(pkg, range)));
  return totals.reduce((a, b) => a + b, 0);
}

async function githubReleases(repo) {
  let total = 0;
  for (let page = 1; ; page++) {
    const batch = await json(
      `https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`
    );
    total += batch.length;
    if (batch.length < 100) return total;
  }
}

function readers({ npm, docker, repo }) {
  const out = {};
  if (npm) {
    out.npmDownloads = () => npmAllTime(npm);
    out.npmLastMonth = () => npmPoint(npm, "last-month");
    out.releases = async () => Object.keys((await npmRegistry(npm)).versions).length;
  }
  if (docker)
    out.dockerPulls = async () =>
      (await json(`https://hub.docker.com/v2/repositories/${docker}/`)).pull_count;
  if (repo) {
    out.stars = async () =>
      (await json(`https://api.github.com/repos/${repo}`)).stargazers_count;
    out.releases ??= () => githubReleases(repo);
  }
  return out;
}

/** @returns {Promise<Record<string, Record<string, number>>>} */
export async function collect(sources, fallback) {
  registry = new Map();
  const products = {};
  await Promise.all(
    sources.map(async (source) => {
      const values = {};
      await Promise.all(
        Object.entries(readers(source)).map(async ([metric, read]) => {
          try {
            const value = await read();
            if (!Number.isFinite(value) || value <= 0) throw new Error(`got ${value}`);
            values[metric] = value;
          } catch (err) {
            const last = fallback?.[source.id]?.[metric];
            console.warn(`[stats] ${source.id}.${metric}: ${err}; using ${last}`);
            if (last) values[metric] = last;
          }
        })
      );
      products[source.id] = values;
    })
  );
  return products;
}

/** @returns {{ asOf: string, sources: object[], products: Record<string, Record<string, number>>, totals: Record<string, number> }} */
export function summarise(sources, products) {
  /** @type {Record<string, number>} */
  const totals = {};
  for (const metric of METRICS)
    totals[metric] = Object.values(products).reduce(
      (sum, p) => sum + (p[metric] ?? 0),
      0
    );
  return { asOf: new Date().toISOString(), sources, products, totals };
}
