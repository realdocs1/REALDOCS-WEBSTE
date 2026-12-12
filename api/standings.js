// Vercel serverless function: /api/standings?code=PL
const ALLOWED = ["PL", "PD", "SA", "BL1", "FL1"];

export default async function handler(req, res) {
  const token = process.env.FOOTBALL_DATA_TOKEN;
  if (!token) return res.status(500).json({ error: "FOOTBALL_DATA_TOKEN is not set" });

  const code = String(req.query.code || "PL").toUpperCase();
  if (!ALLOWED.includes(code)) return res.status(400).json({ error: "Competition not allowed" });

  try {
    const r = await fetch(`https://api.football-data.org/v4/competitions/${code}/standings`, {
      headers: { "X-Auth-Token": token },
    });
    if (!r.ok) return res.status(r.status).json({ error: `API responded ${r.status}` });
    const data = await r.json();

    const total = (data.standings || []).find((s) => s.type === "TOTAL") || (data.standings || [])[0];
    const table = (total?.table || []).map((t) => ({
      pos: t.position,
      team: t.team?.shortName || t.team?.name || "",
      crest: t.team?.crest || "",
      p: t.playedGames,
      w: t.won,
      d: t.draw,
      l: t.lost,
      gd: t.goalDifference,
      pts: t.points,
    }));

    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate=600");
    return res.status(200).json(table);
  } catch (e) {
    return res.status(500).json({ error: "Could not load table" });
  }
}