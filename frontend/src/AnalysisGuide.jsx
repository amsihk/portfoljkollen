import { useState } from "react";

const GUIDE_ITEMS = [
  {
    key: "sharpe",
    title: "Sharpe-kvot (Riskjusterad avkastning)",
    short: "Visar hur mycket avkastning du fått i förhållande till risken.",
    description:
      "Sharpe-kvoten mäter portföljens överavkastning (utöver en riskfri ränta på 2,5 %) dividerat med dess volatilitet. Två portföljer kan ge samma avkastning, men den som svänger mindre får högre Sharpe-kvot.",
    levels: [
      { label: "Låg (< 0,5)", tone: "low", text: "Svag eller negativ ersättning i förhållande till svängningarna." },
      { label: "Medel (0,5 – 0,99)", tone: "mid", text: "Godkänd till bra balans mellan avkastning och risk." },
      { label: "Hög (≥ 1,0)", tone: "high", text: "Stark riskjusterad avkastning – du har fått bra betalt för risken." },
    ],
  },
  {
    key: "volatility",
    title: "Volatilitet (Årlig svängning)",
    short: "Mäter hur mycket portföljens värde svänger upp och ner på ett år.",
    description:
      "Beräknas som standardavvikelsen i portföljens dagliga avkastningar, omräknad till årstakt (252 börsdagar). Högre volatilitet betyder större osäkerhet och kraftigare svängningar på kort sikt.",
    levels: [
      { label: "Låg (< 15 %)", tone: "high", text: "Stabil och relativt lugn aktieportfölj." },
      { label: "Normal (15 – 22 %)", tone: "mid", text: "Typisk svängning för en bred svensk aktieportfölj / OMXS30." },
      { label: "Hög (> 25 %)", tone: "low", text: "Kraftiga kurssvängningar – kräver längre sparhorisont." },
    ],
  },
  {
    key: "beta",
    title: "Beta mot OMXS30",
    short: "Visar hur känslig portföljen är när Stockholmsbörsen rör sig.",
    description:
      "Beräknas genom kovariansen mellan portföljen och OMXS30 dividerat med OMXS30:s varians. Ett beta på 1,0 innebär att portföljen historiskt rört sig i takt med index.",
    levels: [
      { label: "Defensiv (< 0,8)", tone: "high", text: "Svänger mindre än OMXS30 vid breda börsfall och uppgångar." },
      { label: "Marknadslik (0,8 – 1,2)", tone: "mid", text: "Följer Stockholmsbörsens rörelser relativt nära." },
      { label: "Offensiv (> 1,25)", tone: "low", text: "Förstärker börsens rörelser – stiger och faller kraftigare än OMXS30." },
    ],
  },
  {
    key: "drawdown",
    title: "Max Drawdown",
    short: "Största historiska fallet från en topp ner till efterföljande botten.",
    description:
      "Visar den värsta tillfälliga nedgången portföljen hade drabbats av under den valda perioden om man köpte precis på toppen. Ett praktiskt mått på hur stora tapp du behöver tåla mentalt.",
    levels: [
      { label: "Mild (0 till −12 %)", tone: "high", text: "Begränsade tillfälliga nedgångar under perioden." },
      { label: "Måttlig (−12 till −22 %)", tone: "mid", text: "Normala börsrekyler som sker med jämna mellanrum." },
      { label: "Djup (värre än −25 %)", tone: "low", text: "Stort historiskt ras som tar längre tid att återhämta." },
    ],
  },
  {
    key: "correlation",
    title: "Korrelationsmatris (−1 till +1)",
    short: "Mäter hur starkt två aktier tenderar att röra sig åt samma håll.",
    description:
      "Korrelation bygger på kovariansen mellan två aktiers dagliga avkastningar på en skala från −1 till +1. Äger du flera bolag med mycket hög korrelation (t.ex. två storbanker) ger de mindre verklig riskspridning än antalet aktier antyder.",
    levels: [
      { label: "Låg / Negativ (< 0,15)", tone: "high", text: "Rör sig oberoende eller motsatt – ger mycket god riskspridning." },
      { label: "Måttlig (0,15 – 0,74)", tone: "mid", text: "Normalt börssamband med viss diversifieringseffekt." },
      { label: "Hög (≥ 0,75)", tone: "low", text: "Rör sig väldigt lika – begränsad riskspridning mellan dessa innehav." },
    ],
  },
  {
    key: "dividends",
    title: "Utdelning, direktavkastning & totalavkastning",
    short: "Skillnaden mellan utdelning i % och aktiens totala avkastning.",
    description:
      "Direktavkastning beräknas som faktiska utdelningar senaste 12 månaderna (TTM) dividerat med dagens aktiekurs. Kom ihåg att en låg direktavkastning inte är dåligt – tillväxtbolag återinvesterar ofta vinsten och kan ge hög totalavkastning (kursuppgång + utdelning).",
    levels: [
      { label: "Direktavkastning", tone: "mid", text: "Årlig utdelning i förhållande till nuvarande aktiekurs." },
      { label: "Kursavkastning", tone: "mid", text: "Hur mycket själva aktiekursen ökat eller minskat." },
      { label: "Totalavkastning", tone: "high", text: "Samlad avkastning från både kursutveckling och utdelningar." },
    ],
  },
  {
    key: "score",
    title: "Portföljbetyg (0–100) & sparhorisont",
    short: "Sammanvägd bedömning utifrån en fast 3-årsbas och din tidshorisont.",
    description:
      "Totalbetyget summerar fyra delområden: Spridning & koncentration (30 p), Risk & stabilitet (25 p), Riskjusterad avkastning (25 p) och Samvariation (20 p). Betyget utgår alltid från en fast 3-årshistorik så det inte hoppar när du zoomar i graferna – däremot anpassas riskbedömningen efter din valda sparhorisont (1, 3, 5 eller 10+ år).",
    levels: [
      { label: "80 – 100 p", tone: "high", text: "Välbalanserad portfölj med god spridning och stabil profil." },
      { label: "60 – 79 p", tone: "mid", text: "Stabil grund, men ofta med viss sektor- eller bolagskoncentration." },
      { label: "Under 60 p", tone: "low", text: "Förhöjd risk, hög koncentration eller för kort sparhorisont för aktier." },
    ],
  },
];

function AnalysisGuide() {
  // Keep the entire glossary collapsed by default so the analysis page stays compact
  const [isExpanded, setIsExpanded] = useState(false);
  const [openKey, setOpenKey] = useState("sharpe");

  const toggleItem = (key) => {
    setOpenKey((prev) => (prev === key ? null : key));
  };

  return (
    <section
      id="analysis-guide"
      className="analysis-card guide-card"
      aria-label="Förklaring av nyckeltal"
    >
      <button
        type="button"
        className="guide-master-toggle"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
      >
        <div className="guide-master-text">
          <span className="guide-badge">Guide</span>
          <div>
            <h4>Så fungerar analysen & nyckeltalen</h4>
            <p className="guide-subtitle">
              Sharpe-kvot, volatilitet, Beta, Max Drawdown, korrelation, utdelning och portföljbetyg
            </p>
          </div>
        </div>
        <span className="guide-master-btn-label">
          {isExpanded ? "Dölj guide ▲" : "Visa förklaringar ▼"}
        </span>
      </button>

      {isExpanded && (
        <div className="guide-list">
          {GUIDE_ITEMS.map((item) => {
            const isOpen = openKey === item.key;
            return (
              <div key={item.key} className={`guide-item ${isOpen ? "open" : ""}`}>
                <button
                  type="button"
                  className="guide-trigger"
                  aria-expanded={isOpen}
                  onClick={() => toggleItem(item.key)}
                >
                  <div className="guide-trigger-text">
                    <strong>{item.title}</strong>
                    <span>{item.short}</span>
                  </div>
                  <span className="guide-chevron" aria-hidden="true">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                {isOpen && (
                  <div className="guide-body">
                    <p className="guide-description">{item.description}</p>
                    <div className="guide-levels">
                      {item.levels.map((lvl) => (
                        <div key={lvl.label} className="guide-level-row">
                          <span className={`guide-level-badge tone-${lvl.tone}`}>
                            {lvl.label}
                          </span>
                          <span className="guide-level-text">{lvl.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AnalysisGuide;
