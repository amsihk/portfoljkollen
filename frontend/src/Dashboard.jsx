import { useState, useEffect } from "react";
import { getUserData, logout } from "./api";
import AddHoldingForm from "./AddHoldingForm";
import { deleteHolding } from "./api";

function Dashboard({ onLogout }) {
  // State to hold the fetched user and portfolio data
  const [userData, setUserData] = useState(null);

  const fetchPortfolio = async () => { 
    try {
      const data = await getUserData();
      setUserData(data);
    } catch (err) {
      console.error("Could not fetch user data", err);
    }
  };

  useEffect(() => {
    fetchPortfolio();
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
        fetchPortfolio();
    } catch (err) {
        console.error("Kunde inte ta bort aktien", err);
        alert("Något gick fel vid raderingen.");
    }
  }

  return (
    <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <h1>Portföljkollen</h1>
      
      {/* Check if userData has been downloaded from the backend */}
      {userData ? (
        <div>
          <p>Welcome back! You are logged in as: <strong>{userData.email}</strong></p>
          
          {/* Check if the user has any portfolios in the array */}
          {userData.portfolios && userData.portfolios.length > 0 ? (
            
            // Map through the portfolios array
            userData.portfolios.map((portfolio) => (
              <div 
                key={portfolio.id} 
                style={{ border: "1px solid #ccc", padding: "15px", marginTop: "15px", borderRadius: "5px" }}
              >
                <h3>{portfolio.name}</h3>
                
                <h4>Holdings:</h4>
                {portfolio.holdings && portfolio.holdings.length > 0 ? (
                  <ul>
                    {/* Map through the holdings array inside this portfolio */}
                    {portfolio.holdings.map((holding) => (
                    <li key={holding.id} style={{ marginBottom: "10px" }}>
                        <strong>{holding.ticker}</strong>: {holding.shares} shares @ {holding.average_cost} SEK 
                        <button 
                        onClick={() => handleDelete(holding.id)} 
                        style={{ marginLeft: "10px", cursor: "pointer", color: "red" }}
                        >
                        Ta bort
                        </button>
                    </li>
                    ))}
                  </ul>
                ) : (
                  <p>No holdings in this portfolio yet.</p>
                )}
              </div>
            ))
          ) : (
            <p>You do not have any portfolios yet.</p>
          )}
        </div>
      ) : (
        <p>Loading your portfolio...</p>
      )}

      {userData && userData.portfolios && userData.portfolios.length > 0 && (
        <AddHoldingForm 
            portfolioId={userData.portfolios[0].id} 
            onHoldingAdded={fetchPortfolio} 
        />
        )}

      <button onClick={handleLogout} style={{ marginTop: "20px", cursor: "pointer" }}>
        Log Out
      </button>
    </div>
  );
}

export default Dashboard;