import { useState, useEffect } from "react";
import { login, register, loginDemo } from "./api";
import "./Login.css";

function Login({
  initialMode = "login",
  onModeChange,
  onLoginSuccess,
  onBackToLanding,
}) {
  // Toggle between "login" and "register" modes
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingDemo, setIsStartingDemo] = useState(false);

  // Keep local tab state synced when navigating between /login and /register
  useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode]);

  const switchMode = (newMode) => {
    setMode(newMode);
    setError("");
    setConfirmPassword("");
    if (onModeChange) {
      onModeChange(newMode);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "register") {
      if (password.length < 6) {
        setError("Lösenordet måste vara minst 6 tecken långt.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Lösenorden matchar inte.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      onLoginSuccess(false);
    } catch (err) {
      if (mode === "login") {
        setError("Inloggningen misslyckades. Kontrollera e-postadress och lösenord.");
      } else {
        setError(err.message || "Kunde inte skapa konto. Försök igen.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError("");
    setIsStartingDemo(true);
    try {
      await loginDemo();
      onLoginSuccess(true);
    } catch (err) {
      setError(
        err.message ||
          "Kunde inte öppna demoportföljen. Kontrollera att servern är igång."
      );
    } finally {
      setIsStartingDemo(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-wrapper">
        {onBackToLanding && (
          <button
            type="button"
            className="auth-back-link"
            onClick={onBackToLanding}
          >
            ← Tillbaka till startsidan
          </button>
        )}

        <div className="auth-card">
          <div className="auth-brand">
            <button
              type="button"
              className="auth-brand-btn"
              onClick={onBackToLanding}
              disabled={!onBackToLanding}
              aria-label="Portföljkollen – tillbaka till startsidan"
            >
              <span className="auth-brand-mark" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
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
            <p className="auth-subtitle">
              {mode === "login"
                ? "Logga in för att se och analysera din portfölj."
                : "Skapa ett kostnadsfritt konto och kom igång direkt."}
            </p>
          </div>

          {/* Segmented mode switcher */}
          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-mode-btn ${mode === "login" ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Logga in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-mode-btn ${mode === "register" ? "active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Skapa konto
            </button>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="auth-email">E-postadress</label>
              <input
                id="auth-email"
                type="email"
                placeholder="namn@exempel.se"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">Lösenord</label>
              <input
                id="auth-password"
                type="password"
                placeholder={mode === "register" ? "Minst 6 tecken" : "••••••••"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {mode === "register" && (
              <div className="auth-field">
                <label htmlFor="auth-confirm-password">Bekräfta lösenord</label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  placeholder="Upprepa lösenord"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              className="auth-btn-primary"
              disabled={isSubmitting || isStartingDemo}
            >
              {isSubmitting
                ? mode === "login"
                  ? "Loggar in..."
                  : "Skapar konto..."
                : mode === "login"
                ? "Logga in"
                : "Skapa konto"}
            </button>
          </form>

          <div className="auth-divider">
            <span>eller</span>
          </div>

          <button
            type="button"
            className="auth-btn-demo"
            onClick={handleDemoLogin}
            disabled={isSubmitting || isStartingDemo}
          >
            {isStartingDemo ? "Öppnar demoportfölj..." : "Utforska demoportfölj"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Login;
