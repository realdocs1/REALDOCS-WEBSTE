import * as scores from "../functions/api/scores.js";
import * as standings from "../functions/api/standings.js";
import * as rss from "../functions/api/rss.js";

const routes = {
  "/api/scores": scores,
  "/api/standings": standings,
  "/api/rss": rss,
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const mod = routes[url.pathname];
    if (mod && request.method === "GET") {
      return mod.onRequestGet({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
    }
    return env.ASSETS.fetch(request);
  },
};