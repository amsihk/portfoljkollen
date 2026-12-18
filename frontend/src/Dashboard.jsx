import { useState, useEffect } from "react";
import {
  getUserData,
  logout,
  getLivePortfolio,
  getPortfolioAnalysis,
  deleteHolding,
  isDemoSession
} from "./api";
import AddHoldingForm from "./AddHoldingForm";
import CsvImportCard from "./CsvImportCard";
import PortfolioAnalysis from "./PortfolioAnalysis";

import "./Dashboard.css";

function Dashboard({ onLogout, onGoToLanding, onCreateAccountFromDemo }) {
  // State to hold the fetched user and portfolio data
  const [userData, setUserData] = useState(null);

  // State to hold the enriched LIVE data for the first portfolio
  const [livePortfolio, setLivePortfolio] = useState(null);
  const [isLoadingLive, setIsLoadingLive] = useState(false);

  // State to hold analysis data independently from live prices
  const [analysis, setAnalysis] = useState(null);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [analysisPeriod, setAnalysisPeriod] = useState("1y");

  // Active navigation tab ("overview" or "analysis")
  const [activeTab, setActiveTab] = useState("overview");

  const fetchAnalysis = async (portfolioId, period = analysisPeriod) => {
    setIsLoadingAnalysis(true);
    try {
      const analysisData = await getPortfolioAnalysis(portfolioId, period);
      setAnalysis(analysisData);
    } catch (err) {
      console.error("Could not fetch portfolio analysis", err);
    } finally {
      setIsLoadingAnalysis(false);
    }
  };

  // Switch historical analysis period and re-fetch analysis metrics
  const handlePeriodChange = (newPeriod) => {
    setAnalysisPeriod(newPeriod);
    if (userData?.portfolios && userData.portfolios.length > 0) {
      fetchAnalysis(userData.portfolios[0].id, newPeriod);
    }
  };

  const fetchData = async () => {
    try {
      // 1. Fetch user basic info to get the portfolio ID
      const user = await getUserData();
      setUserData(user);

      // 2. If the user has a portfolio, fetch live prices and analysis in parallel
      if (user.portfolios && user.portfolios.length > 0) {
        const portfolioId = user.portfolios[0].id;

        // Trigger analysis without awaiting so the holdings table renders immediately
        fetchAnalysis(portfolioId);

        setIsLoadingLive(true);
        const liveData = await getLivePortfolio(portfolioId);
        setLivePortfolio(liveData);
      }
    } catch (err) {
      console.error("Could not fetch data", err);
    } finally {
      setIsLoadingLive(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    // Remove token from local storage
    logout();
    // Tell App.jsx that the user logged out
    onLogout();
  };

  const handleDelete = async (holdingId) => {
    if (!window.confirm("Är du säker på att du vill ta bort detta innehav?")) {
        return; 
    }
    try {
        await deleteHolding(holdingId);
        // Re-fetch all data to recalculate totals after deletion
        fetchData();
    } catch (err) {
        console.error("Kunde inte ta bort aktien", err);
        alert("Något gick fel vid raderingen.");
    }
  }

  // Detect whether the logged-in user is the shared read-only demo account
  const isDemoUser =
    isDemoSession() || userData?.email === "demo@portfoljkollen.se";

  // Helper function
  const getChangeClass = (value) => {
      if (value > 0) return "positive-change";
      if (value < 0) return "negative-change";
      return "neutral-change";
  };

 return (
    <div className="dashboard-wrapper">
      {/* Top navigation bar */}
      <header className="dashboard-header">
        <div className="header-inner">
          <div className="brand">
            <button
              type="button"
              className="brand-home-btn"
              onClick={() => {
                if (onGoToLanding) {
                  onGoToLanding();
                } else {
                  setActiveTab("overview");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              aria-label="Portföljkollen – gå till startsidan"
            >
              <span className="dashboard-brand-mark" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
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
              <h1>Portföljkollen</h1>
            </button>
            {livePortfolio && (
              <span className="portfolio-badge">{livePortfolio.portfolio_name}</span>
            )}
          </div>
          <div className="header-actions">
            {userData && !isDemoUser && (
              <span className="user-email">{userData.email}</span>
            )}
            <button className="btn-logout" onClick={handleLogout}>
              Logga ut
            </button>
          </div>
        </div>
      </header>

      {/* Read-only demo banner directly below the top header */}
      {isDemoUser && (
        <div className="demo-banner" role="status">
          <div className="demo-banner-inner">
            <span className="demo-banner-text">
              Du visar en skrivskyddad demoportfölj. Skapa ett eget konto för att
              lägga till dina egna innehav.
            </span>
            {onCreateAccountFromDemo && (
              <button
                type="button"
                className="btn-demo-signup"
                onClick={onCreateAccountFromDemo}
              >
                Skapa eget konto
              </button>
            )}
          </div>
        </div>
      )}

      <main className="dashboard-container">
        {userData ? (
          isLoadingLive ? (
            <p className="loading-text">Hämtar live-kurser från marknaden...</p>
          ) : livePortfolio ? (
            <>
              {/* Top KPI Summary Row */}
              <section className="portfolio-summary">
                <div className="summary-card">
                  <span className="summary-label">Totalt marknadsvärde</span>
                  <strong className="summary-value">
                    {livePortfolio.total_value.toLocaleString("sv-SE")} kr
                  </strong>
                </div>
                <div className="summary-card">
                  <span className="summary-label">Investerat belopp</span>
                  <strong className="summary-value">
                    {livePortfolio.total_cost.toLocaleString("sv-SE")} kr
                  </strong>
                </div>
                <div className="summary-card">
                  <span className="summary-label">Total utveckling</span>
                  <strong
                    className={`summary-value ${getChangeClass(
                      livePortfolio.total_profit_loss_sek
                    )}`}
                  >
                    {livePortfolio.total_profit_loss_sek > 0 ? "+" : ""}
                    {livePortfolio.total_profit_loss_sek.toLocaleString("sv-SE")} kr{" "}
                    <span className="summary-percent">
                      ({livePortfolio.total_profit_loss_percent > 0 ? "+" : ""}
                      {livePortfolio.total_profit_loss_percent} %)
                    </span>
                  </strong>
                </div>
              </section>

              {/* Tab switcher below KPI cards */}
              <nav className="dashboard-tabs" aria-label="Portföljvyer">
                <button
                  type="button"
                  className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
                  onClick={() => setActiveTab("overview")}
                >
                  Översikt
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeTab === "analysis" ? "active" : ""}`}
                  onClick={() => setActiveTab("analysis")}
                >
                  Portföljanalys
                </button>
              </nav>

              {/* Active tab content in full width */}
              {activeTab === "overview" ? (
                <div className="tab-panel">
                  <section className="holdings-card">
                    <div className="card-header">
                      <h3>Dina innehav</h3>
                      <span className="card-subtitle">
                        {livePortfolio.holdings.length} aktier
                      </span>
                    </div>

                    {livePortfolio.holdings && livePortfolio.holdings.length > 0 ? (
                      <div className="table-wrapper">
                        <table className="holdings-table">
                          <thead>
                            <tr>
                              <th>Aktie</th>
                              <th className="num">Antal</th>
                              <th className="num">GAV</th>
                              <th className="num">Kurs</th>
                              <th className="num">Värde</th>
                              <th className="num">Utveckling</th>
                              <th></th>
                            </tr>
                          </thead>
                          <tbody>
                            {livePortfolio.holdings.map((holding) => (
                              <tr key={holding.id}>
                                <td>
                                  <div className="stock-name">{holding.name}</div>
                                  <div className="stock-ticker">{holding.ticker}</div>
                                </td>
                                <td className="num">{holding.shares}</td>
                                <td className="num">{holding.average_cost} kr</td>
                                <td className="num">{holding.current_price} kr</td>
                                <td className="num strong-cell">
                                  {holding.market_value.toLocaleString("sv-SE")} kr
                                </td>
                                <td className="num">
                                  <span
                                    className={`change-pill ${getChangeClass(
                                      holding.profit_loss_percent
                                    )}`}
                                  >
                                    {holding.profit_loss_percent > 0 ? "+" : ""}
                                    {holding.profit_loss_percent} %
                                  </span>
                                </td>
                                <td className="action-cell">
                                  <button
                                    className="btn-delete"
                                    disabled={isDemoUser}
                                    title={
                                      isDemoUser
                                        ? "Endast läsläge i demokontot"
                                        : "Ta bort innehav"
                                    }
                                    onClick={() => handleDelete(holding.id)}
                                  >
                                    Sälj
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="empty-text">Inga aktier i denna portfölj ännu.</p>
                    )}
                  </section>

                  {userData.portfolios && userData.portfolios.length > 0 && (
                    isDemoUser ? (
                      <section className="demo-readonly-card">
                        <div>
                          <h4>Lägg till aktie</h4>
                          <p>
                            Endast läsläge i demokontot. Skapa ett eget konto för
                            att lägga till, redigera eller ta bort innehav i din
                            egen portfölj.
                          </p>
                        </div>
                        {onCreateAccountFromDemo && (
                          <button
                            type="button"
                            className="btn-demo-card-cta"
                            onClick={onCreateAccountFromDemo}
                          >
                            Skapa eget konto
                          </button>
                        )}
                      </section>
                    ) : (
                      <>
                        <AddHoldingForm
                          portfolioId={userData.portfolios[0].id}
                          onHoldingAdded={fetchData}
                        />
                        <CsvImportCard
                          portfolioId={userData.portfolios[0].id}
                          onImportSuccess={fetchData}
                        />
                      </>
                    )
                  )}
                </div>
              ) : (
                <div className="tab-panel">
                  <PortfolioAnalysis
                    analysis={analysis}
                    isLoading={isLoadingAnalysis}
                    period={analysisPeriod}
                    onPeriodChange={handlePeriodChange}
                  />
                </div>
              )}
            </>
          ) : (
            <p>Du har ingen portfölj ännu.</p>
          )
        ) : (
          <p className="loading-text">Laddar data...</p>
        )}
      </main>
    </div>
  );
}

export default Dashboard;