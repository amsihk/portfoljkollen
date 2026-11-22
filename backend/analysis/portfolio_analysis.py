def analyze_portfolio(holdings: list[dict]) -> dict:
    """
    Calculates total portfolio value, sector distribution (%),
    and individual holding weights (%).
    """
    total_value = 0.0
    sector_totals = {}

    # Sum total portfolio value and aggregate values per sector
    for holding in holdings:
        value = holding["value"]
        # Fallback to "Unknown" if sector is missing or None
        sector = holding.get("sector") or "Unknown"

        total_value += value

        if sector in sector_totals:
            sector_totals[sector] += value
        else:
            sector_totals[sector] = value

    # Guard against division by zero for empty portfolios
    if total_value == 0:
        return {
            "total_value": 0.0,
            "sector_distribution": {},
            "holding_weights": {}
        }

    # Convert sector totals into percentages
    sector_distribution = {}
    for sector, value in sector_totals.items():
        sector_distribution[sector] = round((value / total_value) * 100, 2)

    # Calculate each holding's percentage weight in the portfolio
    holding_weights = {}
    for holding in holdings:
        ticker = holding["ticker"]
        weight = round((holding["value"] / total_value) * 100, 2)
        holding_weights[ticker] = weight

    return {
        "total_value": round(total_value, 2),
        "sector_distribution": sector_distribution,
        "holding_weights": holding_weights
    }


# Only runs when executing this file directly for local testing
if __name__ == "__main__":
    test_holdings = [
        {"ticker": "INVE-B.ST", "value": 40000, "sector": "Finance"},
        {"ticker": "SHB-A.ST", "value": 10000, "sector": "Finance"},
        {"ticker": "VOLV-B.ST", "value": 30000, "sector": "Producer manufacturing"},
        {"ticker": "AXFO.ST", "value": 20000, "sector": "Retail trade"}
    ]

    result = analyze_portfolio(test_holdings)
    print(result)