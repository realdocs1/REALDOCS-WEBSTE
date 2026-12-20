import FootballMenu from "./FootballMenu";

export default function App() {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="/">REALDOCS <span>SPORT</span></a>
        <span className="header-tag">EUROPEAN FOOTBALL</span>
      </header>

      <main className="home">
        <section className="hero">
          <p className="eyebrow">BEYOND THE FINAL WHISTLE</p>
          <h1 className="headline">
            European Football.
            <span>Every story matters.</span>
          </h1>
          <p className="intro">
            Your destination for European football news,
            league coverage, match analysis and the biggest stories
            from across the game.
          </p>
        </section>

        <section className="league-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE BIGGEST COMPETITIONS</p>
              <h2>Explore European Leagues</h2>
            </div>
            <span className="section-number">01 — 07</span>
          </div>

          <FootballMenu />
        </section>

        <footer className="footer">
          <a className="brand" href="/">REALDOCS <span>SPORT</span></a>
          <p>European football. One destination.</p>
          <p>© {new Date().getFullYear()} REALDOCS SPORT</p>
        </footer>
      </main>
    </>
  );
}