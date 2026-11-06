import { useState, useEffect } from "react";
import { login, logout, isAuthenticated, getUserData } from "./api";

function App() {
  // Initialize state based on whether a token already exists in localStorage
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());
  
  // State variables for the login form inputs and error messages
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [userData, setUserData] = useState(null);


  
  // Trigger this effect whenever 'isLoggedIn' changes
  useEffect(() => {
    // Only fetch if the user is actually logged in
    if (isLoggedIn) {
      
      // Create a temporary async helper function inside the effect
      const fetchPortfolio = async () => {
        try {
          // Fetch the data using our bridge
          const data = await getUserData();
          // Save the fetched data into our React state
          console.log("Data från backend:", data);
          setUserData(data);

        } catch (err) {
          console.error("Could not fetch user data", err);
        }
      };
      // Execute the helper function immediately
      fetchPortfolio();
    }
  }, [isLoggedIn]); // The array tells React to run this effect when 'isLoggedIn' changes

  const handleLogin = async (e) => {
    e.preventDefault(); // Prevent default form submission page reload
    setError(""); // Clear any previous errors
    
    try {
      // Attempt to log in via the API bridge
      await login(email, password);
      setIsLoggedIn(true);
    } catch (err) {
      setError("Login failed. Check your email and password.");
    }
  };

  const handleLogout = () => {
    // Remove token and update UI state
    logout();
    setIsLoggedIn(false);
  };



  // Render the dashboard placeholder if the user is authenticated
  if (isLoggedIn) {
    return (
      <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
        <h1>Portföljkollen</h1>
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
                  <p>Currency: SEK</p>
                  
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

  // Render the login form if the user is not authenticated
  return (
    <div style={{ padding: "20px", maxWidth: "300px", margin: "50px auto", fontFamily: "sans-serif" }}>
      <h1>Portföljkollen</h1>
      <h2>Login</h2>
      
      {/* Display error message if login fails */}
      {error && <p style={{ color: "red" }}>{error}</p>}
      
      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: "10px" }}>
          <label>Email: </label>
          <br />
          <input 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
          />
        </div>
        
        <div style={{ marginBottom: "10px" }}>
          <label>Password: </label>
          <br />
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
          />
        </div>
        
        <button type="submit" style={{ cursor: "pointer" }}>Sign In</button>
      </form>
    </div>
  );
}

export default App;