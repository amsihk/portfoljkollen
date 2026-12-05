import numpy as np
import pandas as pd

# Standard number of trading days per year on the Stockholm Stock Exchange
TRADING_DAYS_PER_YEAR = 252

# Default annual risk-free rate (2.5%) used for Sharpe ratio calculation
DEFAULT_RISK_FREE_RATE = 0.025


def calculate_risk_metrics(
    prices_df: pd.DataFrame,
    weights: dict[str, float],
    benchmark_ticker: str = "^OMX",
    risk_free_rate: float = DEFAULT_RISK_FREE_RATE,
) -> dict:
    """
    Calculates annualized volatility (%), beta vs benchmark, max drawdown (%),
    and Sharpe ratio for a portfolio based on historical daily closing prices.
    """
    empty_result = {
        "volatility": None,
        "beta": None,
        "max_drawdown": None,
        "sharpe_ratio": None,
        "trading_days": 0,
    }

    if prices_df.empty or not weights:
        return empty_result

    # Keep only tickers that exist in the downloaded price DataFrame
    valid_weights = {
        ticker: weight
        for ticker, weight in weights.items()
        if ticker in prices_df.columns and weight > 0
    }

    if not valid_weights:
        return empty_result

    # Normalize weights so they always sum to 1.0 (works for both decimals and percentages)
    total_weight = sum(valid_weights.values())
    normalized_weights = pd.Series(
        {ticker: w / total_weight for ticker, w in valid_weights.items()}
    )

    # Calculate daily percentage returns for the portfolio holdings
    stock_prices = prices_df[list(normalized_weights.index)]
    stock_returns = stock_prices.pct_change().dropna()

    # Require enough trading days for statistically meaningful metrics
    if len(stock_returns) < 10:
        return empty_result

    # Weighted daily portfolio return series
    portfolio_returns = stock_returns.dot(normalized_weights)

    # 1. Annualized Volatility (as decimal and percentage)
    daily_volatility = portfolio_returns.std()
    annual_volatility = daily_volatility * np.sqrt(TRADING_DAYS_PER_YEAR)
    volatility_pct = annual_volatility * 100

    # 2. Sharpe Ratio (annualized return minus risk-free rate, divided by volatility)
    annual_return = portfolio_returns.mean() * TRADING_DAYS_PER_YEAR
    sharpe_ratio = (
        (annual_return - risk_free_rate) / annual_volatility
        if annual_volatility > 0
        else None
    )

    # 3. Max Drawdown (largest peak-to-trough drop over the period, in %)
    cumulative_growth = (1 + portfolio_returns).cumprod()
    running_max = cumulative_growth.cummax()
    drawdowns = (cumulative_growth - running_max) / running_max
    max_drawdown_pct = drawdowns.min() * 100

    # 4. Beta against benchmark (OMXS30)
    beta = None
    if benchmark_ticker in prices_df.columns:
        benchmark_returns = prices_df[benchmark_ticker].pct_change().dropna()

        # Align portfolio and benchmark returns on identical trading dates
        aligned = pd.concat(
            [
                portfolio_returns.rename("portfolio"),
                benchmark_returns.rename("benchmark"),
            ],
            axis=1,
        ).dropna()

        if len(aligned) >= 10:
            covariance = aligned["portfolio"].cov(aligned["benchmark"])
            benchmark_variance = aligned["benchmark"].var()
            if benchmark_variance > 0:
                beta = covariance / benchmark_variance

    return {
        "volatility": round(float(volatility_pct), 2),
        "beta": round(float(beta), 2) if beta is not None else None,
        "max_drawdown": round(float(max_drawdown_pct), 2),
        "sharpe_ratio": round(float(sharpe_ratio), 2) if sharpe_ratio is not None else None,
        "trading_days": int(len(portfolio_returns)),
    }


# Local test using real historical data from market_data.py
if __name__ == "__main__":
    from services.market_data import get_historical_prices

    test_weights = {
        "INVE-B.ST": 0.50,
        "VOLV-B.ST": 0.30,
        "ZZ-B.ST": 0.20,
    }

    prices = get_historical_prices(list(test_weights.keys()), period="1y")
    metrics = calculate_risk_metrics(prices, test_weights)
    print("Riskanalys (1 år mot OMXS30):")
    for key, value in metrics.items():
        print(f"  {key}: {value}")