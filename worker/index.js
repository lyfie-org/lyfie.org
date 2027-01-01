import { collect, summarise } from "../src/lib/numbers.js";

const STATS = "/stats.json";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== STATS || request.method !== "GET")
      return env.ASSETS.fetch(request);

    const key = new Request(new URL(STATS, url));
    const hit = await caches.default.match(key);
    if (hit) return hit;

    const built = await env.ASSETS.fetch(key);
    if (!built.ok) return built;
    const { sources, products } = await built.json();
    const live = summarise(sources, await collect(sources, products));

    const response = new Response(JSON.stringify(live), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff"
      }
    });
    ctx.waitUntil(caches.default.put(key, response.clone()));
    return response;
  }
};
