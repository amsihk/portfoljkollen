import pandas as pd

# Threshold above which two holdings are flagged as highly correlated
HIGH_CORRELATION_THRESHOLD = 0.75

# Minimum number of overlapping trading days required for meaningful correlation
MIN_TRADING_DAYS = 10


def calculate_correlation(
    prices_df: pd.DataFrame,
    tickers: list[str],
    benchmark_ticker: str = "^OMX",
) -> dict:
    """
    Calculates the pairwise return correlation matrix for portfolio holdings
    (excluding the benchmark index) and identifies highly correlated stock pairs.
    """
    empty_result = {
        "tickers": [],
        "matrix": [],
        "high_correlation_pairs": [],
    }

    if prices_df.empty or not tickers:
        return empty_result

    # Deduplicate tickers while preserving order and excluding the benchmark index
    valid_tickers = []
    seen = set()
    for ticker in tickers:
        if (
            ticker != benchmark_ticker
            and ticker in prices_df.columns
            and ticker not in seen
        ):
            valid_tickers.append(ticker)
            seen.add(ticker)

    if len(valid_tickers) < 2:
        return empty_result

    # Calculate daily percentage returns across overlapping trading dates
    stock_returns = prices_df[valid_tickers].pct_change().dropna()

    if len(stock_returns) < MIN_TRADING_DAYS:
        return empty_result

    # Compute correlation matrix and drop any flat/constant series that produce NaNs
    corr_df = stock_returns.corr()
    valid_tickers = [t for t in valid_tickers if not corr_df[t].isna().all()]

    if len(valid_tickers) < 2:
        return empty_result

    corr_df = corr_df.loc[valid_tickers, valid_tickers]

    # Convert to pure Python floats (no numpy scalars or NaN values)
    matrix: list[list[float]] = []
    for row_ticker in valid_tickers:
        row_values = []
        for col_ticker in valid_tickers:
            raw_val = corr_df.loc[row_ticker, col_ticker]
            clean_val = 0.0 if pd.isna(raw_val) else round(float(raw_val), 2)
            row_values.append(clean_val)
        matrix.append(row_values)

    # Extract unique upper-triangle pairs with correlation >= threshold
    high_correlation_pairs = []
    num_tickers = len(valid_tickers)
    for i in range(num_tickers):
        for j in range(i + 1, num_tickers):
            corr_val = matrix[i][j]
            if corr_val >= HIGH_CORRELATION_THRESHOLD:
                high_correlation_pairs.append({
                    "ticker_a": valid_tickers[i],
                    "ticker_b": valid_tickers[j],
                    "correlation": corr_val,
                })

    # Sort strongest correlations first
    high_correlation_pairs.sort(key=lambda pair: pair["correlation"], reverse=True)

    return {
        "tickers": valid_tickers,
        "matrix": matrix,
        "high_correlation_pairs": high_correlation_pairs,
    }


# Local test using real historical data from market_data.py
if __name__ == "__main__":
    from services.market_data import get_historical_prices

    test_tickers = ["SHB-A.ST", "SWED-A.ST", "INVE-B.ST", "VOLV-B.ST", "ATCO-B.ST"]
    prices = get_historical_prices(test_tickers, period="1y")
    result = calculate_correlation(prices, test_tickers)
    print("Tickers:", result["tickers"])
    print("High correlation pairs:", result["high_correlation_pairs"])
