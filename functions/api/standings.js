const ALLOWED = ["PL", "ELC", "PD", "SA", "BL1", "FL1", "DED", "PPL", "CL"];

const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });

export async function onRequestGet(context) {
  const { request, env } = context;
  const token = env.FOOTBALL_DATA_TOKEN;
  if (!token) return json({ error: "FOOTBALL_DATA_TOKEN is not set" }, 500);

  const code = String(new URL(request.url).searchParams.get("code") || "PL").toUpperCase();
  if (!ALLOWED.includes(code)) return json({ error: "Competition not allowed" }, 400);

  const cache = caches.default;
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const r = await fetch(`https://api.football-data.org/v4/competitions/${code}/standings`, {
      headers: { "X-Auth-Token": token },
    });
    if (!r.ok) return json({ error: `API responded ${r.status}` }, r.status);
    const data = await r.json();

    const total = (data.standings || []).find((s) => s.type === "TOTAL") || (data.standings || [])[0];
    const table = (total?.table || []).map((t) => ({
      pos: t.position,
      team: t.team?.shortName || t.team?.name || "",
      crest: t.team?.crest || "",
      p: t.playedGames, w: t.won, d: t.draw, l: t.lost,
      gd: t.goalDifference, pts: t.points,
    }));

    const res = json(table, 200, { "Cache-Control": "public, max-age=600" });
    context.waitUntil(cache.put(request, res.clone()));
    return res;
  } catch (e) {
    return json({ error: "Could not load table" }, 500);
  }
}