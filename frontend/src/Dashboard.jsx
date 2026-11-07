import { useState, useEffect } from "react";
import { getUserData, logout } from "./api";

function Dashboard({ onLogout }) {
  // State to hold the fetched user and portfolio data
  const [userData, setUserData] = useState(null);

  // Fetch portfolio data when the dashboard loads
  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        // Fetch the data using our bridge
        const data = await getUserData();
        // Save the fetched data into our React state
        setUserData(data);
      } catch (err) {
        console.error("Could not fetch user data", err);
      }
    };
    
    // Execute the helper function immediately
    fetchPortfolio();
  }, []); // Empty array ensures this only runs once when the component mounts

  const handleLogout = () => {
    // Remove token from local storage
    logout();
    // Tell App.jsx that the user logged out
    onLogout();
  };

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
                      <li key={holding.id}>
                        <strong>{holding.ticker}</strong>: {holding.shares} shares @ {holding.average_cost} SEK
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

      <button onClick={handleLogout} style={{ marginTop: "20px", cursor: "pointer" }}>
        Log Out
      </button>
    </div>
  );
}

export default Dashboard;