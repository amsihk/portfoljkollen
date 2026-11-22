def generate_insights(analysis_result: dict) -> list[dict]:
    """
    Evaluates portfolio analysis metrics against predefined rules
    and returns a list of human-readable insights for the frontend.
    """
    insights = []

    total_value = analysis_result.get("total_value", 0.0)
    holding_weights = analysis_result.get("holding_weights", {})
    sector_distribution = analysis_result.get("sector_distribution", {})

    # Handle empty portfolio
    if total_value == 0 or not holding_weights:
        insights.append({
            "type": "info",
            "title": "Tom portfölj",
            "message": "Lägg till dina första innehav för att få en analys av risk och spridning."
        })
        return insights

    # Rule 1: Check for high single-stock concentration (> 30%)
    for ticker, weight in holding_weights.items():
        if weight > 30:
            insights.append({
                "type": "warning",
                "title": "Hög bolagsrisk",
                "message": f"{ticker} utgör {weight} % av din portfölj. Ett större ras i bolaget kan påverka hela portföljen kraftigt."
            })

    # Rule 2: Check for high sector concentration (> 40%)
    for sector, weight in sector_distribution.items():
        if weight > 40:
            insights.append({
                "type": "warning",
                "title": "Hög sektorkoncentration",
                "message": f"Sektorn {sector} står för {weight} % av portföljen. Överväg att sprida kapitalet över fler branscher."
            })

    # Rule 3: Check for low number of holdings (< 5)
    num_holdings = len(holding_weights)
    if num_holdings < 5:
        insights.append({
            "type": "info",
            "title": "Låg diversifiering",
            "message": f"Du har just nu bara {num_holdings} innehav. En tumregel för god riskspridning är minst 5–10 bolag i olika branscher."
        })

    # Fallback: Positive feedback if no warnings or notices were triggered
    if not insights:
        insights.append({
            "type": "success",
            "title": "Bra grundspridning",
            "message": "Din portfölj har en jämn fördelning utan extrem koncentration mot enskilda bolag eller sektorer."
        })

    return insights


# Local test using data matching your test portfolio
if __name__ == "__main__":
    sample_analysis = {
        "total_value": 11786.54,
        "sector_distribution": {
            "Health technology": 4.21,
            "Consumer non-durables": 95.79
        },
        "holding_weights": {
            "HNSA.ST": 4.21,
            "ZZ-B.ST": 95.79
        }
    }

    for item in generate_insights(sample_analysis):
        print(f"[{item['type'].upper()}] {item['title']}: {item['message']}")