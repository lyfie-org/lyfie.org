import type { APIRoute } from "astro";
import { numbers } from "../lib/stats";

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await numbers()), {
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
