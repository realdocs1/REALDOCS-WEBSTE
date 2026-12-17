const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });

export async function onRequestGet(context) {
  const { request, env } = context;
  const token = env.FOOTBALL_DATA_TOKEN;
  if (!token) return json({ error: "FOOTBALL_DATA_TOKEN is not set" }, 500);

  const cache = caches.default;
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const today = new Date();
    const dateFrom = today.toISOString().slice(0, 10);
    const end = new Date(today);
    end.setUTCDate(end.getUTCDate() + 8);
    const dateTo = end.toISOString().slice(0, 10);

    const r = await fetch(`https://api.football-data.org/v4/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`, {
      headers: { "X-Auth-Token": token },
    });
    if (!r.ok) return json({ error: `API responded ${r.status}` }, r.status);
    const data = await r.json();

    const statusMap = {
      IN_PLAY: "LIVE", LIVE: "LIVE", PAUSED: "HT",
      FINISHED: "FT", AWARDED: "FT", SCHEDULED: "SOON", TIMED: "SOON",
    };

    const games = (data.matches || []).map((m) => ({
      league: m.competition?.name || "",
      country: m.area?.name || "",
      home: m.homeTeam?.shortName || m.homeTeam?.name || "",
      away: m.awayTeam?.shortName || m.awayTeam?.name || "",
      homeCrest: m.homeTeam?.crest || "",
      awayCrest: m.awayTeam?.crest || "",
      hs: m.score?.fullTime?.home ?? 0,
      as: m.score?.fullTime?.away ?? 0,
      status: statusMap[m.status] || "SOON",
      utcDate: m.utcDate,
    }));

    const res = json(games, 200, { "Cache-Control": "public, max-age=30" });
    context.waitUntil(cache.put(request, res.clone()));
    return res;
  } catch (e) {
    return json({ error: "Could not load scores" }, 500);
  }
}