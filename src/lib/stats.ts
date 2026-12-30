import snapshot from "../data/stats.json";

type Key = keyof typeof snapshot;

export interface Stat {
  value: number;
  label: string;
  href?: string;
}

const NPM_PACKAGE = "@lyfie/luthor";
const NPM_FIRST_DAY = Date.UTC(2026, 1, 12);
const DAY = 86_400_000;

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).hostname}`);
  return (await res.json()) as T;
}

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

async function npmDownloads(range: string): Promise<number> {
  const { downloads } = await json<{ downloads: number }>(
    `https://api.npmjs.org/downloads/point/${range}/${NPM_PACKAGE}`
  );
  return downloads;
}

async function npmAllTime(): Promise<number> {
  const ranges: string[] = [];
  for (let from = NPM_FIRST_DAY; from <= Date.now(); from += 365 * DAY) {
    const to = Math.min(from + 364 * DAY, Date.now());
    ranges.push(`${isoDay(from)}:${isoDay(to)}`);
  }
  const totals = await Promise.all(ranges.map(npmDownloads));
  return totals.reduce((a, b) => a + b, 0);
}

async function stars(repo: string): Promise<number> {
  const { stargazers_count } = await json<{ stargazers_count: number }>(
    `https://api.github.com/repos/lyfie-org/${repo}`
  );
  return stargazers_count;
}

async function papyraReleases(): Promise<number> {
  let total = 0;
  for (let page = 1; ; page++) {
    const batch = await json<unknown[]>(
      `https://api.github.com/repos/lyfie-org/papyra/releases?per_page=100&page=${page}`
    );
    total += batch.length;
    if (batch.length < 100) return total;
  }
}

const sources: Record<Key, () => Promise<number>> = {
  npmDownloads: npmAllTime,
  npmLastMonth: () => npmDownloads("last-month"),
  luthorVersions: async () => {
    const { versions } = await json<{ versions: Record<string, unknown> }>(
      `https://registry.npmjs.org/${NPM_PACKAGE}`
    );
    return Object.keys(versions).length;
  },
  luthorStars: () => stars("luthor"),
  dockerPulls: async () => {
    const { pull_count } = await json<{ pull_count: number }>(
      "https://hub.docker.com/v2/repositories/lyfie/papyra/"
    );
    return pull_count;
  },
  papyraStars: () => stars("papyra"),
  papyraReleases
};

async function load(): Promise<Record<Key, number>> {
  const entries = await Promise.all(
    (Object.keys(sources) as Key[]).map(async (key) => {
      try {
        const value = await sources[key]();
        if (!Number.isFinite(value) || value <= 0) throw new Error(`got ${value}`);
        return [key, value] as const;
      } catch (err) {
        console.warn(
          `[stats] ${key}: ${err instanceof Error ? err.message : err}; using ${snapshot[key]} from stats.json`
        );
        return [key, snapshot[key]] as const;
      }
    })
  );
  return Object.fromEntries(entries) as Record<Key, number>;
}

let cached: ReturnType<typeof load> | undefined;
const getNumbers = () => (cached ??= load());

export async function homeStats(): Promise<Stat[]> {
  const n = await getNumbers();
  return [
    { value: n.npmDownloads, label: "npm downloads", href: "/projects/luthor/" },
    { value: n.dockerPulls, label: "Docker pulls", href: "/projects/papyra/" },
    { value: n.papyraStars + n.luthorStars, label: "GitHub stars" },
    { value: n.luthorVersions + n.papyraReleases, label: "Releases shipped" }
  ];
}

export async function projectStats(id: string): Promise<Stat[]> {
  const n = await getNumbers();
  if (id === "papyra")
    return [
      { value: n.dockerPulls, label: "Docker pulls" },
      { value: n.papyraStars, label: "GitHub stars" },
      { value: n.papyraReleases, label: "Releases shipped" }
    ];
  if (id === "luthor")
    return [
      { value: n.npmDownloads, label: "npm downloads" },
      { value: n.npmLastMonth, label: "Downloads last month" },
      { value: n.luthorVersions, label: "Versions shipped" }
    ];
  return [];
}
