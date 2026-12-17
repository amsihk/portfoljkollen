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


def calculate_performance_series(
    prices_df: pd.DataFrame,
    weights: dict[str, float],
    benchmark_ticker: str = "^OMX",
) -> dict:
    """
    Calculates cumulative percentage performance series starting from 0.0%
    for the weighted portfolio, the OMXS30 benchmark, and each individual holding.
    Returns a JSON-serializable structure formatted directly for Recharts.
    """
    empty_result = {
        "tickers": [],
        "series": [],
    }

    if prices_df.empty or not weights:
        return empty_result

    # Keep only tickers present in prices_df with positive weight
    valid_weights = {
        ticker: weight
        for ticker, weight in weights.items()
        if ticker in prices_df.columns and weight > 0
    }

    if not valid_weights:
        return empty_result

    has_benchmark = benchmark_ticker in prices_df.columns
    stock_tickers = list(valid_weights.keys())
    selected_cols = stock_tickers + ([benchmark_ticker] if has_benchmark else [])

    # Align all series on identical trading dates with no NaN values
    aligned_prices = prices_df[selected_cols].dropna()

    if len(aligned_prices) < 2:
        return empty_result

    # Normalize weights so they sum to 1.0
    total_weight = sum(valid_weights.values())
    normalized_weights = pd.Series(
        {ticker: w / total_weight for ticker, w in valid_weights.items()}
    )

    # Weighted portfolio cumulative percentage return starting at 0.0%
    stock_returns = aligned_prices[stock_tickers].pct_change().fillna(0.0)
    portfolio_returns = stock_returns.dot(normalized_weights)
    portfolio_cum = ((1 + portfolio_returns).cumprod() - 1) * 100
    portfolio_cum.iloc[0] = 0.0

    # Benchmark cumulative percentage return starting at 0.0%
    benchmark_cum = None
    if has_benchmark:
        bench_prices = aligned_prices[benchmark_ticker]
        benchmark_cum = ((bench_prices / bench_prices.iloc[0]) - 1) * 100
        benchmark_cum.iloc[0] = 0.0

    # Individual holding cumulative percentage returns using clean short ticker labels
    short_tickers = []
    stock_cum_map = {}
    for ticker in stock_tickers:
        short_label = ticker[:-3] if ticker.endswith(".ST") else ticker
        short_tickers.append(short_label)
        series_prices = aligned_prices[ticker]
        cum_series = ((series_prices / series_prices.iloc[0]) - 1) * 100
        cum_series.iloc[0] = 0.0
        stock_cum_map[short_label] = cum_series

    # Build Recharts-friendly list of dicts with pure Python floats
    series = []
    for idx, dt in enumerate(aligned_prices.index):
        date_str = dt.strftime("%Y-%m-%d") if hasattr(dt, "strftime") else str(dt)[:10]
        point = {
            "date": date_str,
            "portfolio": round(float(portfolio_cum.iloc[idx]), 2),
        }
        if benchmark_cum is not None:
            point["OMXS30"] = round(float(benchmark_cum.iloc[idx]), 2)
        for short_label in short_tickers:
            point[short_label] = round(float(stock_cum_map[short_label].iloc[idx]), 2)
        series.append(point)

    return {
        "tickers": short_tickers,
        "series": series,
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