import { useState } from "react";
import { isAuthenticated, isDemoSession, logout } from "./api";
import LandingPage from "./LandingPage";
import Login from "./Login";
import Dashboard from "./Dashboard";

function App() {
  // Initialize auth state based on whether a token already exists in localStorage
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());

  // Track active top-level view ("landing", "login", or "dashboard")
  const [activeView, setActiveView] = useState(
    isAuthenticated() ? "dashboard" : "landing"
  );

  // Track whether Login should open on the "login" or "register" tab
  const [initialAuthMode, setInitialAuthMode] = useState("login");

  const handleLogout = () => {
    setIsLoggedIn(false);
    setActiveView("landing");
    setInitialAuthMode("login");
  };

  // Navigate to the landing page when clicking the brand logo in Dashboard
  const handleGoToLanding = () => {
    // Exit read-only demo session cleanly when returning to the landing page
    if (isDemoSession()) {
      logout();
      setIsLoggedIn(false);
    }
    setActiveView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Log out of the read-only demo account and open the registration tab directly
  const handleCreateAccountFromDemo = () => {
    logout();
    setIsLoggedIn(false);
    setInitialAuthMode("register");
    setActiveView("login");
  };

  if (isLoggedIn && activeView === "dashboard") {
    return (
      <Dashboard
        onLogout={handleLogout}
        onGoToLanding={handleGoToLanding}
        onCreateAccountFromDemo={handleCreateAccountFromDemo}
      />
    );
  }

  if (activeView === "login") {
    return (
      <Login
        initialMode={initialAuthMode}
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          setActiveView("dashboard");
        }}
        onBackToLanding={() => {
          setActiveView("landing");
          setInitialAuthMode("login");
        }}
      />
    );
  }

  return (
    <LandingPage
      isLoggedIn={isLoggedIn}
      onOpenDashboard={() => setActiveView("dashboard")}
      onOpenLogin={() => {
        setInitialAuthMode("login");
        setActiveView("login");
      }}
      onDemoSuccess={() => {
        setIsLoggedIn(true);
        setActiveView("dashboard");
      }}
    />
  );
}

export default App;
