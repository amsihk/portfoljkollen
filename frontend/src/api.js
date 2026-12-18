// Base URL to the FastAPI server (configured via VITE_API_URL in production)
export const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

// Function to login and retrieve the JWT token
export const login = async (email, password) => {
  // OAuth2PasswordRequestForm requires URL-encoded data, not JSON
  const formData = new URLSearchParams();
  formData.append("username", email); // FastAPI expects the field to be named 'username'
  formData.append("password", password);

  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Login failed. Please check your credentials.");
  }

  const data = await response.json();
  
  // Store the token and demo flag in the browser's local storage
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("is_demo", data.is_demo ? "true" : "false");
  return data;
};

// One-click demo login: retrieves a JWT token for the pre-seeded demo account
export const loginDemo = async () => {
  const response = await fetch(`${API_URL}/auth/demo`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Kunde inte starta demoportföljen. Kontrollera att servern är igång.");
  }

  const data = await response.json();
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("is_demo", "true");
  return data;
};

// Register a new user, sign them in, and initialize a default portfolio
export const register = async (email, password) => {
  const createRes = await fetch(`${API_URL}/users/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!createRes.ok) {
    let message = "Kunde inte skapa konto. Kontrollera dina uppgifter.";
    try {
      const errBody = await createRes.json();
      if (errBody?.detail) {
        message = errBody.detail;
      }
    } catch {
      // Fall back to default Swedish error message
    }
    throw new Error(message);
  }

  // Log in immediately so the new user receives a JWT token
  const authData = await login(email, password);

  // Create a default portfolio so the dashboard is ready right away
  await fetch(`${API_URL}/portfolios/`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${authData.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: "Min portfölj" }),
  });

  return authData;
};

// Function to logout
export const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("is_demo");
};

// Helper function to check if the user is authenticated
export const isAuthenticated = () => {
  return localStorage.getItem("token") !== null;
};

// Helper function to check if the current session is the read-only demo account
export const isDemoSession = () => {
  return localStorage.getItem("is_demo") === "true";
};

// Function to fetch the logged-in user's portfolio data
export const getUserData = async () => {
  // Get the token from local storage 
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}/users/me`, {
    method: "GET", // GET is used to retrieve data
    headers: {
      "Authorization": `Bearer ${token}`
    }

  });
  
  if (!response.ok) {
    throw new Error("Failed to fetch user data. Token might be invalid.")
  }

  // Convert the response to JSON and return the data
  const data = await response.json();
  return data;
}

export const registerHolding = async (ticker, exchange, shares, averageCost, portfolioId) => {
  // Get JWT-token from local storage
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}/holdings/?portfolio_id=${portfolioId}`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
      body: JSON.stringify({
      ticker: ticker,
      exchange: exchange,
      shares: parseInt(shares),
      average_cost: parseFloat(averageCost) 
    })
  }); 

  if (!response.ok) {
    throw new Error("Couldn't register the holding");
  }

  return response.json();
}

export const deleteHolding = async (holdingId) => {
  // Get JWT-token from local storage
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}/holdings/${holdingId}`, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${token}`
    }
  });
  
  if (!response.ok) {
    throw new Error("Kunde inte ta bort aktien");
  }

  return response.json();

}

// Fetch live portfolio data from backend (including yfinance current prices)
export const getLivePortfolio = async (portfolioId) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/portfolios/${portfolioId}/live`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    if (!response.ok) {
        throw new Error("Kunde inte ladda in portfölj data!");
    }

    return await response.json();
};

// Fetch portfolio analysis for a given historical period (6mo, 1y, 3y, 5y)
export const getPortfolioAnalysis = async (portfolioId, period = "1y") => {
  const token = localStorage.getItem("token");

  const response = await fetch(
    `${API_URL}/portfolios/${portfolioId}/analysis?period=${encodeURIComponent(period)}`,
    {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`
      }
    }
  );

  if (!response.ok) {
    throw new Error("Kunde inte ladda in portföljanalysen.");
  }

  return await response.json();
};

// Upload a portfolio CSV file (Avanza or generic format) to bulk import/update holdings
export const importPortfolioCsv = async (portfolioId, file) => {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}/portfolios/${portfolioId}/import-csv`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    let message = "Kunde inte importera CSV-filen.";
    try {
      const errBody = await response.json();
      if (errBody?.detail) {
        message = errBody.detail;
      }
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }

  return await response.json();
};