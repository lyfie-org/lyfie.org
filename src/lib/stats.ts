import { getCollection } from "astro:content";
import snapshot from "../data/stats.json";
import { collect, summarise } from "./numbers.js";

export type Metric =
  | "npmDownloads"
  | "npmLastMonth"
  | "dockerPulls"
  | "stars"
  | "releases";

export interface Stat {
  value: number;
  label: string;
  /** Where the live value sits in /stats.json, e.g. "totals.stars". */
  key: string;
  href?: string;
}

async function load() {
  const sources = (await getCollection("projects"))
    .filter((p) => p.data.status !== "planned" && (p.data.npm || p.data.docker))
    .sort((a, b) => a.data.order - b.data.order)
    .map(({ id, data }) => ({
      id,
      npm: data.npm,
      docker: data.docker,
      repo: data.repo?.replace("https://github.com/", "")
    }));
  return summarise(sources, await collect(sources, snapshot));
}

let cached: ReturnType<typeof load> | undefined;
export const numbers = () => (cached ??= load());

export async function homeStats(): Promise<Stat[]> {
  const { totals } = await numbers();
  const stat = (metric: Metric, label: string, href?: string): Stat => ({
    value: totals[metric] ?? 0,
    label,
    key: `totals.${metric}`,
    href
  });
  return [
    stat("npmDownloads", "npm downloads", "/projects/luthor/"),
    stat("dockerPulls", "Docker pulls", "/projects/papyra/"),
    stat("stars", "GitHub stars"),
    stat("releases", "Releases shipped")
  ];
}

const PROJECT_STATS: Record<string, [Metric, string][]> = {
  papyra: [
    ["dockerPulls", "Docker pulls"],
    ["stars", "GitHub stars"],
    ["releases", "Releases shipped"]
  ],
  luthor: [
    ["npmDownloads", "npm downloads"],
    ["npmLastMonth", "Downloads last month"],
    ["releases", "Releases shipped"]
  ]
};

export async function projectStats(id: string): Promise<Stat[]> {
  const values = (await numbers()).products[id];
  return (PROJECT_STATS[id] ?? []).map(([metric, label]) => ({
    value: values?.[metric] ?? 0,
    label,
    key: `products.${id}.${metric}`
  }));
}
