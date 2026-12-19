import { useState, useEffect } from "react";
import {
  getUserData,
  logout,
  loginDemo,
  isAuthenticated,
  getLivePortfolio,
  getPortfolioAnalysis,
  deleteHolding,
  isDemoSession
} from "./api";
import AddHoldingForm from "./AddHoldingForm";
import CsvImportCard from "./CsvImportCard";
import PortfolioAnalysis from "./PortfolioAnalysis";

import "./Dashboard.css";

function Dashboard({
  isDemoRoute = false,
  activeTab: controlledTab,
  onTabChange,
  onLogout,
  onGoToLanding,
  onOpenLoginFromDemo,
  onCreateAccountFromDemo,
}) {
  // State to hold the fetched user and portfolio data
  const [userData, setUserData] = useState(null);

  // State to hold the enriched LIVE data for the first portfolio
  const [livePortfolio, setLivePortfolio] = useState(null);
  const [isLoadingLive, setIsLoadingLive] = useState(false);

  // State to hold analysis data independently from live prices
  const [analysis, setAnalysis] = useState(null);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [analysisPeriod, setAnalysisPeriod] = useState("1y");

  // Active navigation tab ("overview" or "analysis"), driven by URL route when provided
  const [localTab, setLocalTab] = useState("overview");
  const activeTab = controlledTab || localTab;

  const setActiveTab = (tab) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setLocalTab(tab);
    }
  };

  // Holding currently pending removal in the custom confirmation modal
  const [holdingToDelete, setHoldingToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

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
      // Ensure a read-only demo token exists when landing directly on /demo or /demo/analys
      if (isDemoRoute && (!isAuthenticated() || !isDemoSession())) {
        await loginDemo();
      }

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

  const handleConfirmDelete = async () => {
    if (!holdingToDelete) return;
    setIsDeleting(true);
    try {
      await deleteHolding(holdingToDelete.id);
      setHoldingToDelete(null);
      // Re-fetch all data to recalculate totals after removal
      fetchData();
    } catch (err) {
      console.error("Kunde inte ta bort innehavet", err);
    } finally {
      setIsDeleting(false);
    }
  };

  // Detect whether the visitor is viewing the read-only demo portfolio
  const isDemoUser =
    isDemoRoute ||
    isDemoSession() ||
    userData?.email === "demo@portfoljkollen.se";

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
            {isDemoUser ? (
              <>
                <button
                  type="button"
                  className="btn-logout"
                  onClick={onOpenLoginFromDemo || handleLogout}
                >
                  Logga in
                </button>
                <button
                  type="button"
                  className="btn-header-primary"
                  onClick={onCreateAccountFromDemo || handleLogout}
                >
                  Skapa konto
                </button>
              </>
            ) : (
              <>
                {userData && (
                  <span className="user-email">{userData.email}</span>
                )}
                <button className="btn-logout" onClick={handleLogout}>
                  Logga ut
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Read-only demo banner directly below the top header */}
      {isDemoUser && (
        <div className="demo-banner" role="status">
          <div className="demo-banner-inner">
            <span className="demo-banner-text">
              Du utforskar en demoportfölj i läsläge. Skapa ett eget konto för
              att lägga till dina egna innehav.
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
                                    type="button"
                                    className="btn-delete"
                                    disabled={isDemoUser}
                                    title={
                                      isDemoUser
                                        ? "Endast läsläge i demoläget"
                                        : "Ta bort innehav från portföljen"
                                    }
                                    onClick={() => setHoldingToDelete(holding)}
                                  >
                                    Ta bort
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
                            Endast läsläge i demoläget. Skapa ett eget konto för
                            att lägga till, importera via CSV eller ta bort
                            innehav i din egen portfölj.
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

      {/* Discreet legal & informational disclaimer footer */}
      <footer className="dashboard-footer">
        <div className="dashboard-footer-inner">
          <p>
            Portföljkollen är ett analysverktyg för överblick och utbildning –
            inte finansiell rådgivning. Inga riktiga aktieköp eller försäljningar
            utförs på plattformen, och historisk avkastning är ingen garanti för
            framtida resultat.
          </p>
        </div>
      </footer>

      {/* Custom confirmation modal replacing native browser window.confirm */}
      {holdingToDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => !isDeleting && setHoldingToDelete(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h4 id="delete-modal-title">Ta bort innehav?</h4>
            <p className="modal-text">
              Vill du ta bort <strong>{holdingToDelete.name}</strong> (
              {holdingToDelete.shares} st) från din portfölj? Detta påverkar bara
              din lista i Portföljkollen.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-modal-cancel"
                disabled={isDeleting}
                onClick={() => setHoldingToDelete(null)}
              >
                Avbryt
              </button>
              <button
                type="button"
                className="btn-modal-danger"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
              >
                {isDeleting ? "Tar bort..." : "Ta bort"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;