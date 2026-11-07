import { useState } from "react";
import { login } from "./api";

function Login({ onLoginSuccess }) {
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
      
      // Tell App.jsx that login was successful
      onLoginSuccess();
    } catch (err) {
      setError("Login failed. Check your email and password.");
    }
  };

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

export default Login;