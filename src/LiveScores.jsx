import { useEffect, useState } from "react";
import Standings from "./Standings";

const SCORES_URL = "/api/scores";

const NAMES = { "Primera Division": "LaLiga", "Primeira Liga": "Liga Portugal" };
const ORDER = ["Premier League", "Championship", "Primera Division", "Serie A", "Bundesliga", "Ligue 1", "Eredivisie", "Primeira Liga", "UEFA Champions League"];

const kigaliTime = (utc) =>
  new Date(utc).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" });

const css = `
.lh-grid{display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}
@media(min-width:900px){.lh-grid{grid-template-columns:minmax(0,2fr) minmax(300px,1fr);align-items:start}}

.ls-row{display:grid;grid-template-columns:52px minmax(0,1fr) 70px minmax(0,1fr) 34px;gap:8px;align-items:center;background:#161616;border-radius:12px;padding:14px 10px;margin-bottom:6px;color:#fff}
.ls-time{font-size:12px;font-weight:700;text-align:center;color:#999}
.ls-time.live{color:#ff4d4d}
.ls-team{display:flex;align-items:center;gap:8px;min-width:0}
.ls-home{justify-content:flex-end;text-align:right}
.ls-name{white-space:normal;overflow-wrap:anywhere;line-height:1.2}
.ls-crest{flex:none;width:26px;height:26px;object-fit:contain}
.ls-score{text-align:center;font-size:17px;white-space:nowrap}
.ls-fav{background:none;border:none;cursor:pointer;font-size:20px;color:#666}
.ls-fav.on{color:#c9a24a}

@media(max-width:640px){
  .ls-row{grid-template-columns:46px minmax(0,1fr) 54px 30px;grid-template-areas:"time home score fav" "time away score fav";row-gap:10px;padding:12px 8px}
  .ls-time{grid-area:time}
  .ls-home{grid-area:home;justify-content:flex-start;text-align:left}
  .ls-away{grid-area:away}
  .ls-score{grid-area:score}
  .ls-fav{grid-area:fav}
  .ls-home .ls-crest{order:1}
  .ls-home .ls-name{order:2}
  .ls-name{font-size:15px}
}
`;

function Crest({ src }) {
  return src ? (
    <img className="ls-crest" src={src} alt="" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
  ) : (
    <span className="ls-crest" />
  );
}

function Row({ g, fav, onFav }) {
  const live = g.status === "LIVE";
  const left = g.status === "SOON" ? kigaliTime(g.utcDate) : g.status;
  return (
    <div className="ls-row">
      <span className={live ? "ls-time live" : "ls-time"}>{live ? "● LIVE" : left}</span>
      <div className="ls-team ls-home">
        <span className="ls-name">{g.home}</span>
        <Crest src={g.homeCrest} />
      </div>
      <b className="ls-score">{g.status === "SOON" ? "–" : `${g.hs} - ${g.as}`}</b>
      <div className="ls-team ls-away">
        <Crest src={g.awayCrest} />
        <span className="ls-name">{g.away}</span>
      </div>
      <button className={fav ? "ls-fav on" : "ls-fav"} onClick={onFav} aria-label="Favourite">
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
  const [showAll, setShowAll] = useState(false);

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

  const orderedGames = [...games].sort((a, b) => {
    const ia = ORDER.indexOf(a.league), ib = ORDER.indexOf(b.league);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });

  const visibleGames = showAll ? orderedGames : orderedGames.slice(0, 5);
  const leagues = [...new Set(visibleGames.map((g) => g.league))];

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "16px 0" }}>
      <style>{css}</style>
      <h2 style={{ margin: "0 0 14px" }}>Today's matches</h2>
      <div className="lh-grid">
        <div>
          {loading && <p>Loading...</p>}
          {error && <p style={{ color: "#f66" }}>Couldn't load scores right now. Please try again shortly.</p>}
          {!loading && !error && games.length === 0 && <p>No matches today.</p>}
          {leagues.map((lg) => {
            const list = visibleGames.filter((g) => g.league === lg);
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
          {orderedGames.length > 5 && (
            <button type="button" onClick={() => setShowAll((value) => !value)}
              style={{display:"block",margin:"16px auto",padding:"11px 28px",borderRadius:8,border:"1px solid #c9a24a",background:"#c9a24a",color:"#111",fontWeight:700,cursor:"pointer"}}>
              {showAll ? "Show Less" : `Show More (${orderedGames.length - 5} more)`}
            </button>
          )}          <small style={{ color: "#888" }}>Times are shown in Kigali time (CAT). Scores update every 30 seconds.</small>
        </div>
        <Standings />
      </div>
    </div>
  );
}