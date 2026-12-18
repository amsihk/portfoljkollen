import csv
import io

# Maximum allowed upload size (2 MB) to protect memory
MAX_CSV_SIZE_BYTES = 2 * 1024 * 1024

# Accepted column header aliases (normalized to lowercase)
TICKER_ALIASES = {"kortnamn", "ticker", "symbol", "aktie"}
NAME_ALIASES = {"namn", "värdepapper", "name", "bolag"}
SHARES_ALIASES = {"volym", "antal", "antal aktier", "shares", "quantity"}
GAV_ALIASES = {
    "gav (sek)",
    "gav",
    "genomsnittligt inköpspris",
    "inköpskurs",
    "average_cost",
    "avg_cost",
}
TYPE_ALIASES = {"typ", "type", "värdepapperstyp", "instrumenttyp"}
CURRENCY_ALIASES = {"valuta", "currency"}

# Instrument types that should be skipped gracefully (Portföljkollen analyzes equities)
NON_STOCK_TYPES = {
    "fund",
    "fond",
    "fonder",
    "certificate",
    "certifikat",
    "warrant",
    "etf",
    "etp",
    "option",
    "bond",
    "obligation",
}


def _normalize_header(header: str) -> str:
    """Strips BOM, quotes, and surrounding whitespace, returning lowercase header."""
    return header.replace("\ufeff", "").strip().strip('"').lower()


def _detect_delimiter(text: str) -> str:
    """Detects whether the CSV file uses semicolon (Avanza/Swedish Excel) or comma."""
    first_line = ""
    for line in text.splitlines():
        if line.strip():
            first_line = line
            break
    return ";" if first_line.count(";") >= first_line.count(",") else ","


def _parse_number(raw_value: str | None) -> float | None:
    """Parses Swedish or international decimal numbers (e.g. '1 250,50 kr' -> 1250.5)."""
    if raw_value is None:
        return None
    cleaned = (
        str(raw_value)
        .replace("\xa0", "")
        .replace(" ", "")
        .replace("kr", "")
        .replace("SEK", "")
        .replace("%", "")
        .strip()
    )
    if not cleaned or cleaned in {"-", "–", "N/A", "nan"}:
        return None
    cleaned = cleaned.replace(",", ".")
    try:
        return float(cleaned)
    except ValueError:
        return None


def _normalize_swedish_ticker(raw_ticker: str) -> str:
    """
    Converts Avanza/manual ticker formats (e.g. 'INVE B', 'SHB_A', 'AXFO')
    into Yahoo Finance / Stockholm Stock Exchange format ('INVE-B.ST', 'AXFO.ST').
    """
    cleaned = raw_ticker.strip().upper().replace(" ", "-").replace("_", "-")
    # Collapse accidental double hyphens
    while "--" in cleaned:
        cleaned = cleaned.replace("--", "-")
    if not cleaned.endswith(".ST"):
        cleaned = f"{cleaned}.ST"
    return cleaned


def _find_column(header_map: dict[str, str], aliases: set[str], preferred: list[str] | None = None) -> str | None:
    """Finds the original CSV column name matching any accepted alias."""
    if preferred:
        for pref in preferred:
            if pref in header_map:
                return header_map[pref]
    for norm_name, orig_name in header_map.items():
        if norm_name in aliases:
            return orig_name
    return None


def parse_portfolio_csv(raw_bytes: bytes) -> dict:
    """
    Parses an uploaded portfolio CSV file (supporting Avanza Swedish exports
    as well as generic ticker/shares/gav CSV files).

    Aggregates duplicate tickers (e.g. across multiple ISK accounts) using
    share-weighted average cost (GAV).
    """
    if not raw_bytes:
        raise ValueError("Filen är tom.")

    if len(raw_bytes) > MAX_CSV_SIZE_BYTES:
        raise ValueError("Filen är för stor (max 2 MB).")

    # Decode UTF-8 (with optional BOM) first, falling back to Windows-1252 / Latin-1
    try:
        text = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw_bytes.decode("cp1252", errors="replace")

    delimiter = _detect_delimiter(text)
    reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)

    if not reader.fieldnames:
        raise ValueError("Kunde inte läsa några kolumnrubriker i CSV-filen.")

    header_map = {
        _normalize_header(field): field
        for field in reader.fieldnames
        if field is not None
    }

    ticker_col = _find_column(header_map, TICKER_ALIASES, preferred=["kortnamn", "ticker"])
    name_col = _find_column(header_map, NAME_ALIASES, preferred=["namn", "värdepapper", "name"])
    shares_col = _find_column(header_map, SHARES_ALIASES, preferred=["volym", "antal", "shares"])
    gav_col = _find_column(header_map, GAV_ALIASES, preferred=["gav (sek)", "gav", "average_cost"])
    type_col = _find_column(header_map, TYPE_ALIASES)
    currency_col = _find_column(header_map, CURRENCY_ALIASES)

    if not ticker_col or not shares_col or not gav_col:
        raise ValueError(
            "CSV-filen saknar nödvändiga kolumner. Kontrollera att filen innehåller "
            "Ticker/Kortnamn, Antal/Volym och GAV."
        )

    aggregated: dict[str, dict] = {}
    skipped: list[dict] = []

    for row in reader:
        raw_ticker = (row.get(ticker_col) or "").strip()
        raw_name = (row.get(name_col) or "").strip() if name_col else ""
        label = raw_name or raw_ticker or "Okänd rad"

        # Skip completely blank rows
        if not raw_ticker and not raw_name:
            continue

        # Skip non-equity instruments (funds, certificates, warrants, ETFs)
        if type_col:
            raw_type = (row.get(type_col) or "").strip().lower()
            if raw_type in NON_STOCK_TYPES or "fond" in raw_type:
                skipped.append({
                    "label": label,
                    "reason": "Fond/övrigt värdepapper (endast aktier stöds)",
                })
                continue

        # Skip non-SEK holdings when currency column is explicitly provided
        if currency_col:
            raw_currency = (row.get(currency_col) or "").strip().upper()
            if raw_currency and raw_currency != "SEK":
                skipped.append({
                    "label": label,
                    "reason": f"Utländsk valuta ({raw_currency}) – endast SEK stöds",
                })
                continue

        if not raw_ticker:
            skipped.append({
                "label": label,
                "reason": "Saknar kortnamn/ticker",
            })
            continue

        shares_val = _parse_number(row.get(shares_col))
        gav_val = _parse_number(row.get(gav_col))

        if shares_val is None or shares_val <= 0:
            skipped.append({
                "label": label,
                "reason": "Ogiltigt antal aktier",
            })
            continue

        if gav_val is None or gav_val <= 0:
            skipped.append({
                "label": label,
                "reason": "Saknar eller ogiltigt GAV",
            })
            continue

        shares_int = int(round(shares_val))
        if shares_int <= 0:
            skipped.append({
                "label": label,
                "reason": "Antal aktier måste vara minst 1",
            })
            continue

        ticker_st = _normalize_swedish_ticker(raw_ticker)

        # Merge duplicate tickers across accounts using weighted average GAV
        if ticker_st in aggregated:
            prev = aggregated[ticker_st]
            total_shares = prev["shares"] + shares_int
            weighted_gav = (
                (prev["shares"] * prev["average_cost"]) + (shares_int * gav_val)
            ) / total_shares
            prev["shares"] = total_shares
            prev["average_cost"] = round(weighted_gav, 2)
        else:
            aggregated[ticker_st] = {
                "ticker": ticker_st,
                "raw_ticker": raw_ticker,
                "name": raw_name,
                "shares": shares_int,
                "average_cost": round(gav_val, 2),
            }

    return {
        "rows": list(aggregated.values()),
        "skipped": skipped,
    }
