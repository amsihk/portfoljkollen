import { useState } from "react";
import { loginDemo } from "./api";
import "./LandingPage.css";

function LandingPage({
  isLoggedIn = false,
  onOpenDashboard,
  onOpenLogin,
  onDemoSuccess,
}) {
  const [isStartingDemo, setIsStartingDemo] = useState(false);
  const [demoError, setDemoError] = useState("");

  // Trigger 1-click demo authentication and enter the dashboard directly
  const handleStartDemo = async () => {
    setDemoError("");
    setIsStartingDemo(true);
    try {
      await loginDemo();
      onDemoSuccess();
    } catch (err) {
      setDemoError(
        err.message ||
          "Kunde inte starta demoportföljen just nu. Försök igen om en stund."
      );
    } finally {
      setIsStartingDemo(false);
    }
  };

  return (
    <div className="landing-page">
      {/* Top navigation bar */}
      <header className="landing-navbar">
        <div className="landing-container navbar-inner">
          <button
            type="button"
            className="landing-brand"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Portföljkollen – gå till toppen"
          >
            <span className="brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 17L9 11L13 14L20 6"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="6" r="2.2" fill="currentColor" />
              </svg>
            </span>
            <span className="brand-title">Portföljkollen</span>
          </button>

          <div className="navbar-actions">
            {isLoggedIn ? (
              <button
                type="button"
                className="btn-nav-primary"
                onClick={onOpenDashboard}
              >
                Gå till min portfölj
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-nav-secondary"
                  onClick={onOpenLogin}
                >
                  Logga in
                </button>
                <button
                  type="button"
                  className="btn-nav-primary"
                  onClick={handleStartDemo}
                  disabled={isStartingDemo}
                >
                  {isStartingDemo ? "Startar demo..." : "Testa demoportfölj"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero section */}
      <main>
        <section className="landing-hero">
          <div className="landing-container hero-grid">
            {/* Left column: Value proposition and primary CTAs */}
            <div className="hero-content">
              <span className="hero-badge">
                Portföljanalys för Stockholmsbörsen
              </span>
              <h1>Få full koll på risken i din aktieportfölj</h1>
              <p className="hero-subtitle">
                Analysera volatilitet, korrelation, branschkoncentration och
                utdelningar mot OMXS30 – samlat i ett tydligt portföljbetyg
                anpassat efter din sparhorisont.
              </p>

              <div className="hero-cta-row">
                {isLoggedIn ? (
                  <button
                    type="button"
                    className="btn-hero-primary"
                    onClick={onOpenDashboard}
                  >
                    Öppna min portfölj
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-hero-primary"
                      onClick={handleStartDemo}
                      disabled={isStartingDemo}
                    >
                      {isStartingDemo
                        ? "Laddar demoportfölj..."
                        : "Testa demoportfölj"}
                    </button>
                    <button
                      type="button"
                      className="btn-hero-secondary"
                      onClick={onOpenLogin}
                    >
                      Logga in / Skapa konto
                    </button>
                  </>
                )}
              </div>

              {demoError && <p className="landing-error">{demoError}</p>}

              <p className="hero-footnote">
                Ingen registrering krävs för att testa demoportföljen med 8
                svenska storbolag.
              </p>
            </div>

            {/* Right column: Static product preview card matching the real dashboard */}
            <div className="hero-preview" aria-label="Exempel på portföljanalys">
              <div className="preview-card">
                <div className="preview-top">
                  <div className="preview-score-group">
                    <div className="preview-ring">
                      <svg width="64" height="64" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="#e2e8f0"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="26"
                          fill="none"
                          stroke="#16a34a"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={163.4}
                          strokeDashoffset={31.0}
                          transform="rotate(-90 32 32)"
                        />
                      </svg>
                      <span className="preview-ring-val">81</span>
                    </div>
                    <div>
                      <span className="preview-eyebrow">Portföljbetyg</span>
                      <div className="preview-score-title">
                        <strong>81 / 100</strong>
                        <span className="preview-status-pill">
                          Välbalanserad
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="preview-horizon-pill">5 års sikt</span>
                </div>

                {/* Illustrative SVG performance curve: Portfolio vs OMXS30 */}
                <div className="preview-chart-box">
                  <div className="preview-chart-legend">
                    <span className="legend-portfolio">
                      <span className="dot-blue" />
                      Portfölj <strong>+24,4 %</strong>
                    </span>
                    <span className="legend-omx">
                      <span className="dot-dashed" />
                      OMXS30 <strong>+15,2 %</strong>
                    </span>
                  </div>

                  <svg
                    className="preview-svg-chart"
                    viewBox="0 0 360 120"
                    fill="none"
                    preserveAspectRatio="none"
                    role="img"
                    aria-label="Exempelgraf: Portfölj +24,4 % mot OMXS30 +15,2 %"
                  >
                    <defs>
                      <linearGradient
                        id="previewAreaGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Subtle horizontal grid lines */}
                    <line x1="0" y1="30" x2="360" y2="30" stroke="#f1f5f9" />
                    <line x1="0" y1="65" x2="360" y2="65" stroke="#f1f5f9" />
                    <line x1="0" y1="100" x2="360" y2="100" stroke="#e2e8f0" strokeDasharray="3 3" />

                    {/* OMXS30 benchmark dashed curve */}
                    <path
                      d="M0 100 C35 94, 65 82, 95 88 C125 93, 155 74, 190 72 C225 70, 255 60, 290 62 C320 63, 340 54, 360 50"
                      stroke="#94a3b8"
                      strokeWidth="2"
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                    />

                    {/* Portfolio shaded area */}
                    <path
                      d="M0 100 C35 90, 65 68, 95 76 C125 84, 155 56, 190 48 C225 40, 255 34, 290 28 C320 22, 340 24, 360 16 L360 120 L0 120 Z"
                      fill="url(#previewAreaGrad)"
                    />

                    {/* Portfolio primary line */}
                    <path
                      d="M0 100 C35 90, 65 68, 95 76 C125 84, 155 56, 190 48 C225 40, 255 34, 290 28 C320 22, 340 24, 360 16"
                      stroke="#2563eb"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* 3 mini risk KPI boxes */}
                <div className="preview-kpi-row">
                  <div className="preview-kpi">
                    <span>Sharpe-kvot</span>
                    <strong className="kpi-green">1,23</strong>
                  </div>
                  <div className="preview-kpi">
                    <span>Volatilitet</span>
                    <strong>16,2 %</strong>
                  </div>
                  <div className="preview-kpi">
                    <span>Beta</span>
                    <strong>0,95</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features grid section */}
        <section className="landing-features">
          <div className="landing-container">
            <div className="features-header">
              <h2>Vad du får ut av analysen</h2>
              <p>
                Byggt för svenska privatinvesterare som vill se bortom enbart
                kursutveckling och förstå portföljens faktiska riskprofil.
              </p>
            </div>

            <div className="features-grid">
              <article className="feature-card">
                <div className="feature-icon icon-blue" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                    <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h3>Portföljbetyg & sparhorisont</h3>
                <p>
                  Få ett sammanvägt betyg mellan 0 och 100 med tydliga delpoäng –
                  anpassat efter om du sparar på 1, 3, 5 eller 10+ års sikt.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon icon-indigo" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M3 17l6-6 4 4 8-8"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M15 7h6v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3>Jämförelse mot OMXS30</h3>
                <p>
                  Följ portföljens utveckling mot OMXS30 över 6 månader till 5 år
                  och tänd enskilda aktier i samma interaktiva graf.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon icon-emerald" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h3>Kvantitativ riskanalys</h3>
                <p>
                  Beräkna annualiserad volatilitet, Beta mot OMXS30, Max Drawdown,
                  Sharpe-kvot samt portföljens direktavkastning och årsutdelning.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon icon-amber" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </div>
                <h3>Korrelationsmatris & insikter</h3>
                <p>
                  Upptäck aktier som rör sig för lika, se din Topp 3- och
                  branschkoncentration och få automatiska riskvarningar på svenska.
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Discreet footer */}
      <footer className="landing-footer">
        <div className="landing-container footer-inner">
          <p>
            Portföljkollen är ett analysverktyg för utbildning och överblick –
            inte finansiell rådgivning. Historisk avkastning är ingen garanti för
            framtida resultat.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
