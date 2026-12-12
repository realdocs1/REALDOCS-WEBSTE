import { useEffect, useState } from "react";

const LEAGUES = [
  ["PL", "Premier League"],
  ["PD", "La Liga"],
  ["SA", "Serie A"],
  ["BL1", "Bundesliga"],
  ["FL1", "Ligue 1"],
];

export default function Standings() {
  const [code, setCode] = useState("PL");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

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

  const line = "1px solid rgba(128,128,128,.35)";

  return (
    <section style={{ maxWidth: 720, margin: "24px auto 0", padding: 16, fontFamily: "system-ui, sans-serif" }}>
      <h2>League Table</h2>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0 12px" }}>
        {LEAGUES.map(([c, name]) => (
          <button
            key={c}
            onClick={() => setCode(c)}
            style={{
              padding: "6px 12px",
              borderRadius: 999,
              border: line,
              cursor: "pointer",
              background: code === c ? "#c9a24a" : "transparent",
              color: code === c ? "#111" : "inherit",
              fontWeight: code === c ? 700 : 400,
            }}
          >
            {name}
          </button>
        ))}
      </div>
      {loading && <p>Biraje...</p>}
      {error && <p style={{ color: "#c00" }}>Ntibishobotse kubona urutonde ubu. Tegereza gato.</p>}
      {!loading && !error && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: "center", borderBottom: line }}>
                <th style={{ padding: 6 }}>#</th>
                <th style={{ textAlign: "left" }}>Team</th>
                <th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.pos} style={{ textAlign: "center", borderBottom: line }}>
                  <td style={{ padding: 6 }}>{r.pos}</td>
                  <td style={{ textAlign: "left" }}>{r.team}</td>
                  <td>{r.p}</td><td>{r.w}</td><td>{r.d}</td><td>{r.l}</td>
                  <td>{r.gd}</td>
                  <td><strong>{r.pts}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}