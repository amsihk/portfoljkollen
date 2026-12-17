from datetime import datetime
import pandas as pd


def calculate_dividend_analysis(
    holdings: list[dict],
    dividend_history: dict[str, pd.Series],
    history_years: int = 5,
) -> dict:
    """
    Computes trailing 12-month (TTM) dividend metrics per holding and for the full portfolio,
    plus an estimated multi-year historical annual dividend series based on current share counts.
    """
    empty_result = {
        "portfolio_yield": 0.0,
        "total_annual_dividend": 0.0,
        "monthly_average_dividend": 0.0,
        "dividend_paying_count": 0,
        "total_holdings_count": 0,
        "holdings": [],
        "annual_history": [],
    }

    if not holdings:
        return empty_result

    current_year = datetime.now().year
    years_range = list(range(current_year - history_years + 1, current_year + 1))
    annual_totals = {year: 0.0 for year in years_range}

    total_portfolio_value = 0.0
    total_annual_dividend = 0.0
    dividend_paying_count = 0
    holding_rows = []

    for holding in holdings:
        ticker = holding["ticker"]
        name = holding.get("name") or ticker
        shares = float(holding.get("shares", 0))
        current_price = float(holding.get("current_price", 0.0))
        market_value = float(holding.get("value", 0.0))

        total_portfolio_value += market_value

        div_series = dividend_history.get(ticker)
        ttm_div_per_share = 0.0

        if div_series is not None and not div_series.empty:
            # Handle timezone-aware vs timezone-naive DatetimeIndex safely
            if div_series.index.tz is not None:
                cutoff = pd.Timestamp.now(tz=div_series.index.tz) - pd.Timedelta(days=365)
            else:
                cutoff = pd.Timestamp.now() - pd.Timedelta(days=365)

            recent_divs = div_series[div_series.index >= cutoff]
            ttm_div_per_share = float(recent_divs.sum())

            # Aggregate historical annual payouts based on current share count
            for year in years_range:
                year_divs = div_series[div_series.index.year == year]
                if not year_divs.empty:
                    annual_totals[year] += float(year_divs.sum()) * shares

        annual_dividend = ttm_div_per_share * shares
        dividend_yield = (
            (ttm_div_per_share / current_price) * 100
            if current_price > 0 and ttm_div_per_share > 0
            else 0.0
        )

        if annual_dividend > 0:
            dividend_paying_count += 1
            total_annual_dividend += annual_dividend

        holding_rows.append({
            "ticker": ticker,
            "name": name,
            "dividend_per_share": round(float(ttm_div_per_share), 2),
            "dividend_yield": round(float(dividend_yield), 2),
            "annual_dividend": round(float(annual_dividend), 2),
        })

    # Compute each holding's percentage share of total portfolio dividends
    for row in holding_rows:
        row["share_of_dividends"] = (
            round((row["annual_dividend"] / total_annual_dividend) * 100, 1)
            if total_annual_dividend > 0
            else 0.0
        )

    # Sort holdings by highest annual dividend contribution first
    holding_rows.sort(key=lambda item: item["annual_dividend"], reverse=True)

    portfolio_yield = (
        (total_annual_dividend / total_portfolio_value) * 100
        if total_portfolio_value > 0
        else 0.0
    )

    annual_history = [
        {
            "year": str(year),
            "amount": round(float(annual_totals[year]), 2),
        }
        for year in years_range
    ]

    return {
        "portfolio_yield": round(float(portfolio_yield), 2),
        "total_annual_dividend": round(float(total_annual_dividend), 2),
        "monthly_average_dividend": round(float(total_annual_dividend / 12.0), 2),
        "dividend_paying_count": int(dividend_paying_count),
        "total_holdings_count": int(len(holdings)),
        "holdings": holding_rows,
        "annual_history": annual_history,
    }
