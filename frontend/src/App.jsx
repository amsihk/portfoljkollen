import { useState } from "react";
import { login, logout, isAuthenticated } from "./api";

function App() {
  // Initialize state based on whether a token already exists in localStorage
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());
  
  // State variables for the login form inputs and error messages
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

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
        <p>Welcome! You are securely logged in.</p>
        <button onClick={handleLogout}>Log Out</button>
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