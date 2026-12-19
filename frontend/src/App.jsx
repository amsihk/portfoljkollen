import { useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { isAuthenticated, isDemoSession, logout } from "./api";
import LandingPage from "./LandingPage";
import Login from "./Login";
import Dashboard from "./Dashboard";

function App() {
  const navigate = useNavigate();

  // Track real authentication and read-only demo session state
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());
  const [isDemo, setIsDemo] = useState(isDemoSession());

  const isRealUserLoggedIn = isLoggedIn && !isDemo;

  const handleLogout = () => {
    logout();
    setIsLoggedIn(false);
    setIsDemo(false);
    navigate("/");
  };

  // Navigate to the landing page without treating a demo visitor as a logged-in user
  const handleGoToLanding = () => {
    if (isDemoSession()) {
      logout();
      setIsLoggedIn(false);
      setIsDemo(false);
    }
    navigate("/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Exit read-only demo mode and go to login or registration
  const handleOpenLoginFromDemo = () => {
    logout();
    setIsLoggedIn(false);
    setIsDemo(false);
    navigate("/login");
  };

  const handleCreateAccountFromDemo = () => {
    logout();
    setIsLoggedIn(false);
    setIsDemo(false);
    navigate("/register");
  };

  const handleAuthSuccess = (asDemo = false) => {
    setIsLoggedIn(true);
    setIsDemo(Boolean(asDemo));
    navigate(asDemo ? "/demo" : "/dashboard");
  };

  return (
    <Routes>
      {/* Public landing page */}
      <Route
        path="/"
        element={
          <LandingPage
            isLoggedIn={isRealUserLoggedIn}
            onOpenDashboard={() => navigate("/dashboard")}
            onOpenLogin={() => navigate("/login")}
            onDemoSuccess={() => handleAuthSuccess(true)}
          />
        }
      />

      {/* Login & Registration views */}
      <Route
        path="/login"
        element={
          <Login
            initialMode="login"
            onModeChange={(newMode) =>
              navigate(newMode === "register" ? "/register" : "/login", {
                replace: true,
              })
            }
            onLoginSuccess={handleAuthSuccess}
            onBackToLanding={() => navigate("/")}
          />
        }
      />
      <Route
        path="/register"
        element={
          <Login
            initialMode="register"
            onModeChange={(newMode) =>
              navigate(newMode === "register" ? "/register" : "/login", {
                replace: true,
              })
            }
            onLoginSuccess={handleAuthSuccess}
            onBackToLanding={() => navigate("/")}
          />
        }
      />

      {/* Read-only demo routes (supports browser Back between tabs and landing page) */}
      <Route
        path="/demo"
        element={
          <Dashboard
            isDemoRoute
            activeTab="overview"
            onTabChange={(tab) =>
              navigate(tab === "analysis" ? "/demo/analys" : "/demo")
            }
            onLogout={handleLogout}
            onGoToLanding={handleGoToLanding}
            onOpenLoginFromDemo={handleOpenLoginFromDemo}
            onCreateAccountFromDemo={handleCreateAccountFromDemo}
          />
        }
      />
      <Route
        path="/demo/analys"
        element={
          <Dashboard
            isDemoRoute
            activeTab="analysis"
            onTabChange={(tab) =>
              navigate(tab === "analysis" ? "/demo/analys" : "/demo")
            }
            onLogout={handleLogout}
            onGoToLanding={handleGoToLanding}
            onOpenLoginFromDemo={handleOpenLoginFromDemo}
            onCreateAccountFromDemo={handleCreateAccountFromDemo}
          />
        }
      />

      {/* Authenticated user dashboard routes */}
      <Route
        path="/dashboard"
        element={
          isRealUserLoggedIn ? (
            <Dashboard
              activeTab="overview"
              onTabChange={(tab) =>
                navigate(tab === "analysis" ? "/dashboard/analys" : "/dashboard")
              }
              onLogout={handleLogout}
              onGoToLanding={handleGoToLanding}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/dashboard/analys"
        element={
          isRealUserLoggedIn ? (
            <Dashboard
              activeTab="analysis"
              onTabChange={(tab) =>
                navigate(tab === "analysis" ? "/dashboard/analys" : "/dashboard")
              }
              onLogout={handleLogout}
              onGoToLanding={handleGoToLanding}
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Fallback route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
