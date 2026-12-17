def generate_insights(
    analysis_result: dict,
    risk_metrics: dict | None = None,
    correlation_data: dict | None = None,
    dividend_data: dict | None = None,
) -> list[dict]:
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

    # Rule 4: Risk-based insights when historical metrics are available
    if risk_metrics:
        volatility = risk_metrics.get("volatility")
        beta = risk_metrics.get("beta")
        max_drawdown = risk_metrics.get("max_drawdown")
        sharpe_ratio = risk_metrics.get("sharpe_ratio")

        if volatility is not None and volatility > 25:
            insights.append({
                "type": "warning",
                "title": "Hög volatilitet",
                "message": (
                    f"Portföljens årliga volatilitet är {volatility} %, vilket innebär "
                    "kraftiga kurssvängningar och högre risk."
                ),
            })

        if beta is not None and beta > 1.25:
            insights.append({
                "type": "warning",
                "title": "Hög marknadskänslighet (Beta)",
                "message": (
                    f"Ett beta på {beta} innebär att portföljen historiskt har svängt "
                    "betydligt mer än OMXS30."
                ),
            })
        elif beta is not None and beta < 0.8:
            insights.append({
                "type": "info",
                "title": "Defensiv portfölj",
                "message": (
                    f"Ett beta på {beta} visar att portföljen historiskt har varit mindre "
                    "känslig för breda börsfall än OMXS30."
                ),
            })

        if max_drawdown is not None and max_drawdown < -20:
            insights.append({
                "type": "warning",
                "title": "Stort historiskt ras",
                "message": (
                    f"Portföljens största nedgång från topp till botten under vald period var "
                    f"{max_drawdown} %."
                ),
            })

        if sharpe_ratio is not None and sharpe_ratio >= 1.0:
            insights.append({
                "type": "success",
                "title": "Stark riskjusterad avkastning",
                "message": (
                    f"En Sharpe-kvot på {sharpe_ratio} visar att du har fått bra betalt "
                    "i avkastning i förhållande till risken."
                ),
            })

    # Rule 5: Correlation-based insights for strongly correlated stock pairs
    if correlation_data:
        high_pairs = correlation_data.get("high_correlation_pairs", [])
        for pair in high_pairs[:2]:
            ticker_a = pair["ticker_a"].replace(".ST", "")
            ticker_b = pair["ticker_b"].replace(".ST", "")
            corr_val = pair["correlation"]
            insights.append({
                "type": "warning",
                "title": "Hög korrelation mellan innehav",
                "message": (
                    f"{ticker_a} och {ticker_b} har haft en historisk korrelation på {corr_val:.2f}. "
                    "Aktierna har historiskt rört sig mycket lika, vilket ger mindre riskspridning än man kan tro."
                ),
            })

    # Rule 6: Dividend-based insights when trailing 12-month dividend data is available
    if dividend_data:
        portfolio_yield = dividend_data.get("portfolio_yield", 0.0)
        total_annual = dividend_data.get("total_annual_dividend", 0.0)
        div_holdings = dividend_data.get("holdings", [])
        paying_count = dividend_data.get("dividend_paying_count", 0)

        if portfolio_yield >= 4.0 and total_annual > 0:
            formatted_kr = f"{int(round(total_annual)):,}".replace(",", " ")
            insights.append({
                "type": "success",
                "title": "Stark direktavkastning",
                "message": (
                    f"Din portfölj har en beräknad direktavkastning på {portfolio_yield:.2f} %, "
                    f"vilket motsvarar cirka {formatted_kr} kr per år i utdelningar baserat på senaste 12 månaderna."
                ),
            })

        if paying_count >= 2 and div_holdings:
            top_payer = div_holdings[0]
            if top_payer.get("share_of_dividends", 0.0) > 45.0:
                insights.append({
                    "type": "info",
                    "title": "Koncentrerad utdelningskälla",
                    "message": (
                        f"{top_payer['name']} står för {top_payer['share_of_dividends']} % av portföljens "
                        "totala årsutdelning. En sänkt utdelning där påverkar kassaflödet tydligt."
                    ),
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