import { useEffect, useState } from "react";

const SCORES_URL = "/api/scores";

const kigaliTime = (utc) =>
  new Date(utc).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Kigali",
  });

const label = {
  LIVE: "● Live",
  HT: "Ikiruhuko",
  FT: "Byarangiye",
  SOON: "Irategerejwe",
};

export default function LiveScores() {
  const [games, setGames] = useState([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stop = false;
    const load = () =>
      fetch(SCORES_URL)
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => {
          if (stop) return;
          setGames(d);
          setError(false);
        })
        .catch(() => !stop && setError(true))
        .finally(() => !stop && setLoading(false));
    load();
    const id = setInterval(load, 30000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, []);

  const leagues = [...new Set(games.map((g) => g.league))];

  return (
    <section style={{ maxWidth: 720, margin: "0 auto", padding: 16, fontFamily: "system-ui, sans-serif" }}>
      <h2>Imikino ya Live</h2>
      {loading && <p>Biraje...</p>}
      {error && <p style={{ color: "#c00" }}>Ntibishobotse kubona amanota ubu. Tegereza gato.</p>}
      {!loading && !error && games.length === 0 && <p>Nta mukino uri uyu munsi.</p>}
      {leagues.map((lg) => (
        <div key={lg} style={{ marginBottom: 20 }}>
          <h3 style={{ margin: "8px 0", fontSize: 16 }}>{lg}</h3>
          {games
            .filter((g) => g.league === lg)
            .map((g, i) => (
              <div
                key={i}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 70px 1fr 90px",
                  gap: 8,
                  alignItems: "center",
                  padding: "8px 10px",
                  borderBottom: "1px solid #ddd",
                }}
              >
                <span style={{ textAlign: "right" }}>{g.home}</span>
                <strong style={{ textAlign: "center" }}>
                  {g.status === "SOON" ? kigaliTime(g.utcDate) : `${g.hs} - ${g.as}`}
                </strong>
                <span>{g.away}</span>
                <small style={{ color: g.status === "LIVE" ? "#d00" : "#666" }}>{label[g.status]}</small>
              </div>
            ))}
        </div>
      ))}
      <small style={{ color: "#666" }}>Amasaha ni ay'i Kigali. Bihinduka buri masegonda 30.</small>
    </section>
  );
}