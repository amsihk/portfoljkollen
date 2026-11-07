import { useState } from "react";
import { isAuthenticated } from "./api";
import Login from "./Login";
import Dashboard from "./Dashboard";

function App() {
  // Initialize state based on whether a token already exists in localStorage
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());

  return (
    <div>
      {/* If logged in, show Dashboard. Otherwise, show Login. */}
      {isLoggedIn ? (
        <Dashboard onLogout={() => setIsLoggedIn(false)} />
      ) : (
        <Login onLoginSuccess={() => setIsLoggedIn(true)} />
      )}
    </div>
  );
}

export default App;