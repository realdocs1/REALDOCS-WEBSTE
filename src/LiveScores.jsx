import { useEffect, useState } from "react";
import Standings from "./Standings";

const SCORES_URL = "/api/scores";

const NAMES = { "Primera Division": "LaLiga", "Primeira Liga": "Liga Portugal" };
const ORDER = ["Premier League", "Primera Division", "Serie A", "Bundesliga", "Ligue 1", "Championship", "Eredivisie", "Primeira Liga"];

const kigaliTime = (utc) =>
  new Date(utc).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" });

function Row({ g, fav, onFav }) {
  const live = g.status === "LIVE";
  const left = g.status === "SOON" ? kigaliTime(g.utcDate) : g.status;
  const crest = (src) =>
    src ? (
      <img src={src} alt="" width="26" height="26" style={{ objectFit: "contain" }} onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
    ) : (
      <span style={{ width: 26 }} />
    );
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "52px minmax(0,1fr) 26px 64px 26px minmax(0,1fr) 34px",
        gap: 8,
        alignItems: "center",
        background: "#161616",
        borderRadius: 12,
        padding: "14px 10px",
        marginBottom: 6,
        color: "#fff",
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 700, color: live ? "#ff4d4d" : "#999", textAlign: "center" }}>
        {live ? "● LIVE" : left}
      </span>
      <span style={{ textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.home}</span>
      {crest(g.homeCrest)}
      <b style={{ textAlign: "center", fontSize: 17, whiteSpace: "nowrap" }}>
        {g.status === "SOON" ? "–" : `${g.hs} - ${g.as}`}
      </b>
      {crest(g.awayCrest)}
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.away}</span>
      <button
        onClick={onFav}
        aria-label="Favourite"
        style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: fav ? "#c9a24a" : "#666" }}
      >
        {fav ? "★" : "☆"}
      </button>
    </div>
  );
}

export default function LiveScores() {
  const [games, setGames] = useState([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [favs, setFavs] = useState({});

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

  const leagues = [...new Set(games.map((g) => g.league))].sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "16px 0" }}>
      <style>{`
        .lh-grid{display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}
        @media(min-width:900px){.lh-grid{grid-template-columns:minmax(0,2fr) minmax(300px,1fr);align-items:start}}
      `}</style>
      <h2 style={{ margin: "0 0 14px" }}>Today's matches</h2>
      <div className="lh-grid">
        <div>
          {loading && <p>Loading...</p>}
          {error && <p style={{ color: "#f66" }}>Couldn't load scores right now. Please try again shortly.</p>}
          {!loading && !error && games.length === 0 && <p>No matches today.</p>}
          {leagues.map((lg) => {
            const list = games.filter((g) => g.league === lg);
            return (
              <div key={lg} style={{ marginBottom: 18 }}>
                <div style={{ padding: "6px 4px 8px" }}>
                  <div style={{ fontWeight: 700 }}>{NAMES[lg] || lg}</div>
                  <div style={{ fontSize: 12, color: "#999" }}>{list[0]?.country}</div>
                </div>
                {list.map((g, i) => {
                  const k = `${g.home}-${g.away}-${g.utcDate}`;
                  return <Row key={k + i} g={g} fav={!!favs[k]} onFav={() => setFavs({ ...favs, [k]: !favs[k] })} />;
                })}
              </div>
            );
          })}
          <small style={{ color: "#888" }}>Times are shown in Kigali time (CAT). Scores update every 30 seconds.</small>
        </div>
        <Standings />
      </div>
    </div>
  );
}