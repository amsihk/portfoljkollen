// Base URL to the FastAPI server
const API_URL = "http://127.0.0.1:8000";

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
  
  // Store the token in the browser's local storage
  localStorage.setItem("token", data.access_token);
  return data;
};

// Function to logout
export const logout = () => {
  localStorage.removeItem("token");
};

// Helper function to check if the user is authenticated
export const isAuthenticated = () => {
  return localStorage.getItem("token") !== null;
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