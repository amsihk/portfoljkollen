import { useState, useEffect } from "react";
import { getUserData, logout, getLivePortfolio, deleteHolding } from "./api";
import AddHoldingForm from "./AddHoldingForm";

function Dashboard({ onLogout }) {
  // State to hold the fetched user and portfolio data
  const [userData, setUserData] = useState(null);
  
  // State to hold the enriched LIVE data for the first portfolio
  const [livePortfolio, setLivePortfolio] = useState(null);
  const [isLoadingLive, setIsLoadingLive] = useState(false);

  const fetchData = async () => { 
    try {
      // 1. Fetch user basic info to get the portfolio ID
      const user = await getUserData();
      setUserData(user);

      // 2. If the user has a portfolio, fetch the LIVE yfinance data for it
      if (user.portfolios && user.portfolios.length > 0) {
        setIsLoadingLive(true);
        const portfolioId = user.portfolios[0].id;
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

  // Helper function
  const getChangeClass = (value) => {
      if (value > 0) return "positive-change";
      if (value < 0) return "negative-change";
      return "neutral-change";
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Portföljkollen</h1>
        <button className="btn-logout" onClick={handleLogout}>Logga ut</button>
      </div>
      
      {userData ? (
        <div className="dashboard-content">
          <p>Inloggad som: <strong>{userData.email}</strong></p>
          
          {isLoadingLive ? (
             <p className="loading-text">Hämtar live-kurser från marknaden...</p>
          ) : livePortfolio ? (
            <div className="portfolio-section">
              <h2>{livePortfolio.portfolio_name}</h2>
              
              {/* Portfolio Totals Summary */}
              <div className="portfolio-summary">
                  <div className="summary-card">
                      <span className="summary-label">Totalt Marknadsvärde</span>
                      <strong className="summary-value">{livePortfolio.total_value.toLocaleString("sv-SE")} SEK</strong>
                  </div>
                  <div className="summary-card">
                      <span className="summary-label">Investerat Belopp</span>
                      <strong className="summary-value">{livePortfolio.total_cost.toLocaleString("sv-SE")} SEK</strong>
                  </div>
                  <div className="summary-card">
                      <span className="summary-label">Utveckling</span>
                      <strong className={`summary-value ${getChangeClass(livePortfolio.total_profit_loss_sek)}`}>
                          {livePortfolio.total_profit_loss_sek > 0 ? "+" : ""}{livePortfolio.total_profit_loss_sek.toLocaleString("sv-SE")} SEK 
                          ({livePortfolio.total_profit_loss_percent > 0 ? "+" : ""}{livePortfolio.total_profit_loss_percent} %)
                      </strong>
                  </div>
              </div>
              
              {/* Holdings Table */}
              <div className="holdings-section">
                <h4>Dina innehav:</h4>
                {livePortfolio.holdings && livePortfolio.holdings.length > 0 ? (
                  <table className="holdings-table">
                    <thead>
                      <tr>
                        <th>Aktie</th>
                        <th>Antal</th>
                        <th>GAV</th>
                        <th>Senaste Pris</th>
                        <th>Värde</th>
                        <th>Utveckling</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {livePortfolio.holdings.map((holding) => (
                        <tr key={holding.id}>
                          <td>
                            <strong>{holding.name}</strong><br/>
                            <small>{holding.ticker}</small>
                          </td>
                          <td>{holding.shares}</td>
                          <td>{holding.average_cost} SEK</td>
                          <td>{holding.current_price} SEK</td>
                          <td>{holding.market_value.toLocaleString("sv-SE")} SEK</td>
                          <td className={getChangeClass(holding.profit_loss_percent)}>
                              {holding.profit_loss_percent > 0 ? "+" : ""}{holding.profit_loss_percent} %
                          </td>
                          <td>
                              <button className="btn-delete" onClick={() => handleDelete(holding.id)}>
                                Sälj
                              </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p>Inga aktier i denna portfölj ännu.</p>
                )}
              </div>
            </div>
          ) : (
            <p>Du har ingen portfölj ännu.</p>
          )}
        </div>
      ) : (
        <p>Laddar data...</p>
      )}

      {/* Sökformuläret */}
      {userData && userData.portfolios && userData.portfolios.length > 0 && (
        <div className="add-holding-section">
            <AddHoldingForm 
                portfolioId={userData.portfolios[0].id} 
                onHoldingAdded={fetchData} 
            />
        </div>
      )}
    </div>
  );
}

export default Dashboard;