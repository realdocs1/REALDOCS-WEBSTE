import { useEffect, useState } from "react";

const LEAGUES = [
  ["PL", "Premier League"],
  ["ELC", "Championship"],
  ["PD", "LaLiga"],
  ["SA", "Serie A"],
  ["BL1", "Bundesliga"],
  ["FL1", "Ligue 1"],
  ["DED", "Eredivisie"],
  ["PPL", "Liga Portugal"],
  ["CL", "Champions League"],
];

const card = { background: "#161616", borderRadius: 16, padding: 16, color: "#fff" };

export default function Standings() {
  const [code, setCode] = useState("PL");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    let stop = false;
    setLoading(true);
    setError(false);
    fetch(`/api/standings?code=${code}`)
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((d) => !stop && setRows(d))
      .catch(() => !stop && setError(true))
      .finally(() => !stop && setLoading(false));
    return () => {
      stop = true;
    };
  }, [code]);

  const name = LEAGUES.find(([c]) => c === code)[1];
  const shown = full ? rows : rows.slice(0, 5);

  return (
    <aside style={card}>
      <h3 style={{ margin: "0 0 12px", fontSize: 17 }}>{name} table</h3>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        {LEAGUES.map(([c, n]) => (
          <button
            key={c}
            onClick={() => { setCode(c); setFull(false); }}
            style={{
              padding: "5px 10px",
              borderRadius: 999,
              border: "1px solid #333",
              cursor: "pointer",
              fontSize: 12,
              background: code === c ? "#c9a24a" : "transparent",
              color: code === c ? "#111" : "#ddd",
              fontWeight: code === c ? 700 : 400,
            }}
          >
            {n}
          </button>
        ))}
      </div>

      {loading && <p style={{ color: "#aaa" }}>Loading...</p>}
      {error && <p style={{ color: "#f66" }}>Couldn't load the table right now. Please try again shortly.</p>}

      {!loading && !error && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 34px 38px 38px", gap: 4, color: "#888", fontSize: 12, padding: "0 0 6px 8px" }}>
            <span>#</span><span>Team</span>
            <span style={{ textAlign: "center" }}>P</span>
            <span style={{ textAlign: "center" }}>GD</span>
            <span style={{ textAlign: "center" }}>PTS</span>
          </div>
          {shown.map((r) => (
            <div
              key={r.pos}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 1fr 34px 38px 38px",
                gap: 4,
                alignItems: "center",
                padding: "9px 0 9px 8px",
                borderLeft: r.pos <= 4 ? "3px solid #2f6bff" : "3px solid transparent",
                fontSize: 14,
              }}
            >
              <span style={{ color: "#aaa" }}>{r.pos}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                {r.crest && <img src={r.crest} alt="" width="22" height="22" style={{ objectFit: "contain" }} onError={(e) => (e.currentTarget.style.display = "none")} />}
                <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.team}</b>
              </span>
              <span style={{ textAlign: "center", color: "#ccc" }}>{r.p}</span>
              <span style={{ textAlign: "center", color: "#ccc" }}>{r.gd}</span>
              <b style={{ textAlign: "center" }}>{r.pts}</b>
            </div>
          ))}
          {rows.length > 5 && (
            <button
              onClick={() => setFull(!full)}
              style={{ marginTop: 10, width: "100%", padding: 8, borderRadius: 10, border: "1px solid #333", background: "transparent", color: "#ddd", cursor: "pointer" }}
            >
              {full ? "Show less" : "Show full table"}
            </button>
          )}
        </>
      )}
    </aside>
  );
}