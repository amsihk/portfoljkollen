import { useState, useEffect } from "react";
import { registerHolding } from "./api"; 

function AddHoldingForm({ portfolioId, onHoldingAdded }) {
    // State variables for the form inputs matching the backend schema
    const [ticker, setTicker] = useState("");
    const [exchange, setExchange] = useState("STO");
    const [shares, setShares] = useState("");
    const [averageCost, setAverageCost] = useState("");

    // State variables specifically for the search autocomplete functionality
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);

    // Effect hook to handle the debounce search logic
    useEffect(() => {

        if (ticker) {
            return;
        }
        // Only search if the query is at least 2 characters long
        if (searchQuery.length < 2) {
            setSearchResults([]);
            setShowDropdown(false);
            return;
        }

        // Set a 300ms delay before calling the backend to prevent spamming the API
        const delayDebounceFn = setTimeout(async () => {
            try {
                // Assuming you store the JWT token in localStorage. Adjust if needed.
                const token = localStorage.getItem("token");
                const response = await fetch(`http://localhost:8000/stocks/search?q=${searchQuery}`, {
                    headers: {
                        "Authorization": `Bearer ${token}`
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    setSearchResults(data);
                    setShowDropdown(true);
                }
            } catch (error) {
                console.error("Error fetching stocks from backend", error);
            }
        }, 300);

        // Cleanup function to cancel the timeout if the user keeps typing
        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery]);

    const handleSelectStock = (stock) => {
        // Lock in the backend ticker ID for submission
        setTicker(stock.ticker);
        // Show the readable name in the input field
        setSearchQuery(stock.name);
        // Hide the dropdown menu
        setShowDropdown(false);
    };

    const handleSubmit = async (e) => {
        // Prevent default form submission behavior
        e.preventDefault();

        // Prevent submission if the user typed a name but didn't select an option from the list
        if (!ticker) {
            alert("Vänligen välj en aktie från söklistan.");
            return;
        }

        try {
            // Call the API to save the holding
            await registerHolding(ticker, exchange, shares, averageCost, portfolioId);
            
            // Clear the form fields after successful submission
            setTicker("");
            setSearchQuery("");
            setExchange("STO");
            setShares("");
            setAverageCost("");
            
            // Notify the user that the holding was saved
            alert("Innehavet har sparats!"); 

            if (onHoldingAdded) {
                onHoldingAdded();
            }
            
        } catch (error) {
            console.error("Could not save the holding", error);
        }
    }

    return (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px", maxWidth: "250px", marginTop: "20px" }}>
            <h3>Lägg till aktie</h3>
            
            {/* Wrapper div for relative positioning of the dropdown */}
            <div style={{ position: "relative" }}>
                <input 
                    type="text"
                    placeholder="Sök aktie (t.ex. Investor)" 
                    value={searchQuery} 
                    onChange={(e) => {
                        setSearchQuery(e.target.value);
                        // Reset the ticker if the user starts typing something new
                        setTicker("");
                    }} 
                    style={{ width: "100%", boxSizing: "border-box" }}
                    required
                />
                
                {/* The dropdown list that appears when there are results */}
                {showDropdown && searchResults.length > 0 && (
                    <ul style={{ 
                        position: "absolute", 
                        top: "100%", 
                        left: 0, 
                        right: 0, 
                        backgroundColor: "#fff", 
                        border: "1px solid #ccc", 
                        listStyle: "none", 
                        padding: 0, 
                        margin: 0, 
                        maxHeight: "150px", 
                        overflowY: "auto", 
                        zIndex: 10 
                    }}>
                        {searchResults.map((stock) => (
                            <li 
                                key={stock.ticker}
                                onClick={() => handleSelectStock(stock)}
                                style={{ 
                                    padding: "8px", 
                                    cursor: "pointer", 
                                    borderBottom: "1px solid #eee",
                                    fontSize: "14px",
                                    color: "#333"
                                }}
                                onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#f0f0f0"}
                                onMouseOut={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                            >
                                {stock.name} ({stock.ticker})
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <input 
                placeholder="Börs (t.ex. STO)" 
                value={exchange} 
                onChange={(e) => setExchange(e.target.value)} 
                required
            />
            <input 
                type="number"
                min="0"
                step="any"
                placeholder="Antal aktier" 
                value={shares} 
                onChange={(e) => setShares(e.target.value)} 
                required
            />
            <input 
                type="number"
                min="0"
                step="any"
                placeholder="Snittpris (GAV)" 
                value={averageCost} 
                onChange={(e) => setAverageCost(e.target.value)} 
                required
            />
            <button type="submit" style={{ cursor: "pointer" }}>Spara innehav</button>
        </form>
    );
}

export default AddHoldingForm;