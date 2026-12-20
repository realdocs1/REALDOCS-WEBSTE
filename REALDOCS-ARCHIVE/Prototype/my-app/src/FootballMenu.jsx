const LEAGUES = [
  { name: "Premier League", country: "England", flag: "gb", number: "01" },
  { name: "La Liga", country: "Spain", flag: "es", number: "02" },
  { name: "Serie A", country: "Italy", flag: "it", number: "03" },
  { name: "Bundesliga", country: "Germany", flag: "de", number: "04" },
  { name: "Ligue 1", country: "France", flag: "fr", number: "05" },
  { name: "Primeira Liga", country: "Portugal", flag: "pt", number: "06" },
  { name: "Eredivisie", country: "Netherlands", flag: "nl", number: "07" },
];

export default function FootballMenu({ leagues = LEAGUES, onSelect }) {
  return (
    <div className="league-grid">
      {leagues.map((league) => (
        <button
          type="button"
          key={league.name}
          className="league-card"
          onClick={() => onSelect?.(league)}
        >
          <span className="league-number">{league.number}</span>
          <img
            className="league-flag"
            src={`https://flagcdn.com/w80/${league.flag}.png`}
            alt={`${league.country} flag`}
          />
          <span className="league-info">
            <strong>{league.name}</strong>
            <small>{league.country}</small>
          </span>
          <span className="league-arrow">↗</span>
        </button>
      ))}
    </div>
  );
}