import { useState, useRef, useEffect } from "react";

const footballLeagues = [
  { name: "Premier League", flag: "\u{1F1EC}\u{1F1E7}", path: "/leagues/premier-league" },
  { name: "La Liga", flag: "\u{1F1EA}\u{1F1F8}", path: "/leagues/la-liga" },
  { name: "Serie A", flag: "\u{1F1EE}\u{1F1F9}", path: "/leagues/serie-a" },
  { name: "Bundesliga", flag: "\u{1F1E9}\u{1F1EA}", path: "/leagues/bundesliga" },
  { name: "Ligue 1", flag: "\u{1F1EB}\u{1F1F7}", path: "/leagues/ligue-1" },
  { name: "Primeira Liga", flag: "\u{1F1F5}\u{1F1F9}", path: "/leagues/primeira-liga" },
  { name: "Eredivisie", flag: "\u{1F1F3}\u{1F1F1}", path: "/leagues/eredivisie" },
];

function FootballLeaguesMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="football-leagues-menu" ref={menuRef}>
      <button
        type="button"
        className="league-menu-title"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        {"\u26BD"} FOOTBALL LEAGUES
        <span
          aria-hidden="true"
          className={open ? "league-menu-arrow open" : "league-menu-arrow"}
        >
          {"\u2304"}
        </span>
      </button>

      {open && (
        <div className="league-dropdown" role="menu">
          {footballLeagues.map((league) => (
            <a
              key={league.path}
              href={league.path}
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <span aria-hidden="true">{league.flag}</span>
              {league.name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default FootballLeaguesMenu;
