# Mapping from English database sector names to Swedish display names
SECTOR_TRANSLATIONS = {
    "Commercial services": "Företagstjänster",
    "Communications": "Kommunikation",
    "Consumer durables": "Sällanköpsvaror",
    "Consumer non-durables": "Dagligvaror",
    "Consumer services": "Konsumenttjänster",
    "Distribution services": "Distributionstjänster",
    "Electronic technology": "Elektronikteknik",
    "Energy minerals": "Energiråvaror",
    "Finance": "Finans",
    "Health services": "Hälsovårdstjänster",
    "Health technology": "Medicinteknik",
    "Industrial services": "Industritjänster",
    "Miscellaneous": "Övrigt",
    "Non-energy minerals": "Gruvdrift & metaller",
    "Process industries": "Processindustri",
    "Producer manufacturing": "Tillverkningsindustri",
    "Retail trade": "Detaljhandel",
    "Technology services": "IT-tjänster & mjukvara",
    "Transportation": "Transport",
    "Utilities": "Kraftförsörjning",
    "Unknown": "Okänd bransch",
}


def translate_sector(sector: str | None) -> str:
    """Translates an English sector name to Swedish, with fallback to original."""
    if not sector:
        return "Okänd bransch"
    return SECTOR_TRANSLATIONS.get(sector, sector)


def analyze_portfolio(holdings: list[dict]) -> dict:
    """
    Calculates total portfolio value, sector distribution (%),
    and individual holding weights (%).
    """
    total_value = 0.0
    sector_totals = {}

    # Sum total portfolio value and aggregate values per translated sector
    for holding in holdings:
        value = holding["value"]
        sector = translate_sector(holding.get("sector"))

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
            "holding_weights": {},
            "concentration": {
                "top_3": 0.0,
                "top_5": 0.0,
            },
        }

    # Convert sector totals into percentages
    sector_distribution = {}
    for sector, value in sector_totals.items():
        sector_distribution[sector] = round((value / total_value) * 100, 2)

    # Calculate each holding's percentage weight using the readable stock name
    holding_weights = {}
    for holding in holdings:
        label = holding.get("name") or holding["ticker"]
        weight = round((holding["value"] / total_value) * 100, 2)
        holding_weights[label] = weight

    # Calculate Top 3 and Top 5 holding concentration percentages
    sorted_weights = sorted(holding_weights.values(), reverse=True)
    top_3_concentration = min(round(sum(sorted_weights[:3]), 2), 100.0)
    top_5_concentration = min(round(sum(sorted_weights[:5]), 2), 100.0)

    return {
        "total_value": round(total_value, 2),
        "sector_distribution": sector_distribution,
        "holding_weights": holding_weights,
        "concentration": {
            "top_3": top_3_concentration,
            "top_5": top_5_concentration,
        },
    }


# Only runs when executing this file directly for local testing
if __name__ == "__main__":
    test_holdings = [
        {"ticker": "INVE-B.ST", "name": "Investor AB ser. B", "value": 40000, "sector": "Finance"},
        {"ticker": "SHB-A.ST", "name": "Handelsbanken A", "value": 10000, "sector": "Finance"},
        {"ticker": "VOLV-B.ST", "name": "Volvo AB ser. B", "value": 30000, "sector": "Producer manufacturing"},
        {"ticker": "AXFO.ST", "name": "Axfood AB", "value": 20000, "sector": "Retail trade"}
    ]

    result = analyze_portfolio(test_holdings)
    print(result)