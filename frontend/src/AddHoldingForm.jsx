import { useState } from "react";
import { registerHolding } from "./api"; 

function AddHoldingForm({ portfolioId, onHoldingAdded }) {
    // State variables for the form inputs matching the backend schema
    const [ticker, setTicker] = useState("");
    const [exchange, setExchange] = useState("STO");
    const [shares, setShares] = useState("");
    const [averageCost, setAverageCost] = useState("");

    const handleSubmit = async (e) => {
        // Prevent default form submission behavior
        e.preventDefault();

        try {
            // Call the API to save the holding
            await registerHolding(ticker, exchange, shares, averageCost, portfolioId);
            
            // Clear the form fields after successful submission
            setTicker("");
            setExchange("STO");
            setShares("");
            setAverageCost("");
            
            // Notify the user that the holding was saved
            alert("Innehavet har sparats!"); 

            if (onHoldingAdded) {
                onHoldingAdded();
            }
            
        } catch (error) {
            console.error("Kunde inte spara innehavet", error);
        }
    }

    return (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "10px", maxWidth: "200px", marginTop: "20px" }}>
            <h3>Lägg till aktie</h3>
            <input 
                placeholder="Aktiesymbol (t.ex. INVE-B)" 
                value={ticker} 
                onChange={(e) => setTicker(e.target.value)} 
                required
            />
            <input 
                placeholder="Börs (t.ex. STO)" 
                value={exchange} 
                onChange={(e) => setExchange(e.target.value)} 
                required
            />
            <input 
                type="number"
                min="0"
                placeholder="Antal aktier" 
                value={shares} 
                onChange={(e) => setShares(e.target.value)} 
                required
            />
            <input 
                type="number"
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