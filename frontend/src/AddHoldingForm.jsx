import { useState, useEffect } from "react";
import { API_URL, registerHolding } from "./api";
import "./AddHoldingForm.css";

function AddHoldingForm({ portfolioId, onHoldingAdded }) {
  // State variables for the form inputs
  const [ticker, setTicker] = useState("");
  const [exchange, setExchange] = useState("STO");
  const [shares, setShares] = useState("");
  const [averageCost, setAverageCost] = useState("");

  // State variables for the search autocomplete functionality
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // Debounced search against backend when typing a stock name
  useEffect(() => {
    if (ticker) {
      return;
    }

    if (searchQuery.length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${API_URL}/stocks/search?q=${encodeURIComponent(searchQuery)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setSearchResults(data);
          setShowDropdown(true);
        }
      } catch (error) {
        console.error("Error fetching stocks from backend", error);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, ticker]);

  const handleSelectStock = (stock) => {
    setTicker(stock.ticker);
    // Keep exchange hidden in state so backend schema stays satisfied
    setExchange(stock.exchange || "STO");
    setSearchQuery(stock.name);
    setShowDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!ticker) {
      alert("Vänligen välj en aktie från söklistan.");
      return;
    }

    try {
      await registerHolding(ticker, exchange, shares, averageCost, portfolioId);

      // Clear form fields after successful submission
      setTicker("");
      setSearchQuery("");
      setExchange("STO");
      setShares("");
      setAverageCost("");

      if (onHoldingAdded) {
        onHoldingAdded();
      }
    } catch (error) {
      console.error("Could not save the holding", error);
      alert("Kunde inte spara innehavet.");
    }
  };

  return (
    <form className="add-holding-form" onSubmit={handleSubmit}>
      <h3>Lägg till aktie</h3>

      <div className="form-row">
        {/* Stock search with autocomplete dropdown */}
        <div className="form-group search-wrapper">
          <label>Aktie</label>
          <input
            type="text"
            placeholder="Sök aktie (t.ex. Investor)"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setTicker("");
            }}
            required
          />

          {showDropdown && searchResults.length > 0 && (
            <ul className="search-dropdown">
              {searchResults.map((stock) => (
                <li
                  key={stock.ticker}
                  className="search-dropdown-item"
                  onClick={() => handleSelectStock(stock)}
                >
                  <strong>{stock.name}</strong>
                  <span>{stock.ticker}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="form-group">
          <label>Antal</label>
          <input
            type="number"
            min="0"
            step="any"
            placeholder="t.ex. 50"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>GAV (SEK)</label>
          <input
            type="number"
            min="0"
            step="any"
            placeholder="t.ex. 245.50"
            value={averageCost}
            onChange={(e) => setAverageCost(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-submit">
          Spara innehav
        </button>
      </div>
    </form>
  );
}

export default AddHoldingForm;