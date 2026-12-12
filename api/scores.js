// Vercel serverless function: /api/scores
export default async function handler(req, res) {
  const token = process.env.FOOTBALL_DATA_TOKEN;
  if (!token) return res.status(500).json({ error: "FOOTBALL_DATA_TOKEN is not set" });

  try {
    const r = await fetch("https://api.football-data.org/v4/matches", {
      headers: { "X-Auth-Token": token },
    });
    if (!r.ok) return res.status(r.status).json({ error: `API responded ${r.status}` });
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

    res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=30");
    return res.status(200).json(games);
  } catch (e) {
    return res.status(500).json({ error: "Could not load scores" });
  }
}