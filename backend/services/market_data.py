import time
import pandas as pd
import yfinance as yf

# Default benchmark ticker for the Stockholm Stock Exchange (OMXS30)
DEFAULT_BENCHMARK = "^OMX"

# Cache time-to-live in seconds (12 hours)
CACHE_TTL_SECONDS = 12 * 60 * 60

# In-memory cache storing historical closing price Series:
# Key: (ticker, period) -> Value: (cached_timestamp, pd.Series)
_history_cache: dict[tuple[str, str], tuple[float, pd.Series]] = {}

# In-memory cache storing historical dividend Series:
# Key: ticker -> Value: (cached_timestamp, pd.Series)
_dividend_cache: dict[str, tuple[float, pd.Series]] = {}


def _is_cache_valid(cache_key: tuple[str, str]) -> bool:
    """Checks if a cached entry exists and has not exceeded the TTL."""
    if cache_key not in _history_cache:
        return False

    cached_at, _ = _history_cache[cache_key]
    return (time.time() - cached_at) < CACHE_TTL_SECONDS


def get_historical_prices(
    tickers: list[str],
    period: str = "1y",
    include_benchmark: bool = True,
) -> pd.DataFrame:
    """
    Fetches historical daily closing prices for the given tickers (and optionally OMXS30).
    Uses an in-memory cache so only missing or expired tickers are downloaded from yfinance.

    Returns a pandas DataFrame with dates as index and ticker symbols as columns.
    """
    # Build a unique, ordered list of tickers to fetch
    requested_tickers = list(dict.fromkeys(tickers))
    if include_benchmark and DEFAULT_BENCHMARK not in requested_tickers:
        requested_tickers.append(DEFAULT_BENCHMARK)

    if not requested_tickers:
        return pd.DataFrame()

    # Determine which tickers need to be fetched from Yahoo Finance
    missing_tickers = [
        ticker
        for ticker in requested_tickers
        if not _is_cache_valid((ticker, period))
    ]

    if missing_tickers:
        raw_data = yf.download(
            missing_tickers,
            period=period,
            auto_adjust=True,
            progress=False,
        )

        if not raw_data.empty and "Close" in raw_data:
            close_data = raw_data["Close"]
            now = time.time()

            # Handle both single-ticker (Series) and multi-ticker (DataFrame) responses
            if isinstance(close_data, pd.Series):
                ticker = missing_tickers[0]
                series = close_data.dropna()
                if not series.empty:
                    _history_cache[(ticker, period)] = (now, series)
            elif isinstance(close_data, pd.DataFrame):
                for ticker in missing_tickers:
                    if ticker in close_data.columns:
                        series = close_data[ticker].dropna()
                        if not series.empty:
                            _history_cache[(ticker, period)] = (now, series)

    # Assemble the final DataFrame from cached Series
    price_series = {}
    for ticker in requested_tickers:
        cache_key = (ticker, period)
        if cache_key in _history_cache:
            _, series = _history_cache[cache_key]
            price_series[ticker] = series

    if not price_series:
        return pd.DataFrame()

    # Combine all series into one DataFrame aligned by trading date
    prices_df = pd.DataFrame(price_series)
    return prices_df.sort_index()


def get_dividend_history(tickers: list[str]) -> dict[str, pd.Series]:
    """
    Fetches historical dividend payout Series (date -> amount per share) for each ticker
    using yfinance Ticker.dividends (avoiding slow/unreliable .info calls).
    Results are cached in memory for CACHE_TTL_SECONDS.
    """
    unique_tickers = list(dict.fromkeys(tickers))
    result: dict[str, pd.Series] = {}
    now = time.time()

    for ticker in unique_tickers:
        cached = _dividend_cache.get(ticker)
        if cached is not None and (now - cached[0]) < CACHE_TTL_SECONDS:
            result[ticker] = cached[1]
            continue

        try:
            divs = yf.Ticker(ticker).dividends
            if divs is None or not isinstance(divs, pd.Series):
                divs = pd.Series(dtype=float)
            else:
                divs = divs.dropna()
        except Exception:
            divs = pd.Series(dtype=float)

        _dividend_cache[ticker] = (now, divs)
        result[ticker] = divs

    return result


def clear_cache() -> None:
    """Clears all cached historical price and dividend data (useful for testing)."""
    _history_cache.clear()
    _dividend_cache.clear()


# Local test to verify yfinance fetching and cache speed
if __name__ == "__main__":
    test_tickers = ["INVE-B.ST", "VOLV-B.ST", "ZZ-B.ST"]

    t0 = time.time()
    df_first = get_historical_prices(test_tickers, period="1y")
    t1 = time.time()
    print(f"Första anropet (yfinance): {t1 - t0:.2f} s | Rader: {len(df_first)}")
    print(df_first.tail())

    t2 = time.time()
    df_second = get_historical_prices(test_tickers, period="1y")
    t3 = time.time()
    print(f"\nAndra anropet (cache): {t3 - t2:.4f} s | Rader: {len(df_second)}")