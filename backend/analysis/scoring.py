# Supported planned investment horizons evaluated simultaneously for instant UI switching
HORIZON_DEFINITIONS = [
    ("1y", "1 år"),
    ("3y", "3 år"),
    ("5y", "5 år"),
    ("10y+", "10+ år"),
]

DEFAULT_HORIZON = "5y"


def _score_diversification(analysis_result: dict) -> dict:
    """
    Scores structural portfolio diversification and concentration (0-30 points).
    Penalties for high single-stock, Top 3, or sector concentration remain equally
    strict across all time horizons because time does not eliminate concentration risk.
    """
    holding_weights = analysis_result.get("holding_weights", {})
    sector_distribution = analysis_result.get("sector_distribution", {})
    concentration = analysis_result.get("concentration", {})

    num_holdings = len(holding_weights)
    max_stock = max(holding_weights.values()) if holding_weights else 100.0
    max_sector = max(sector_distribution.values()) if sector_distribution else 100.0
    top_3 = concentration.get("top_3", 100.0)

    # 1. Holding count points (0-10)
    if num_holdings >= 10:
        count_pts = 10
    elif num_holdings >= 8:
        count_pts = 9
    elif num_holdings >= 6:
        count_pts = 7
    elif num_holdings >= 4:
        count_pts = 5
    elif num_holdings >= 2:
        count_pts = 3
    else:
        count_pts = 1

    # 2. Single-stock concentration points (0-8)
    if max_stock <= 15:
        stock_pts = 8
    elif max_stock <= 20:
        stock_pts = 7
    elif max_stock <= 25:
        stock_pts = 6
    elif max_stock <= 35:
        stock_pts = 4
    elif max_stock <= 50:
        stock_pts = 2
    else:
        stock_pts = 0

    # 3. Top-3 concentration points (0-6)
    if top_3 <= 45:
        top3_pts = 6
    elif top_3 <= 55:
        top3_pts = 5
    elif top_3 <= 65:
        top3_pts = 4
    elif top_3 <= 75:
        top3_pts = 2
    elif top_3 <= 85:
        top3_pts = 1
    else:
        top3_pts = 0

    # 4. Sector concentration points (0-6)
    if max_sector <= 30:
        sector_pts = 6
    elif max_sector <= 35:
        sector_pts = 5
    elif max_sector <= 45:
        sector_pts = 4
    elif max_sector <= 60:
        sector_pts = 2
    elif max_sector <= 75:
        sector_pts = 1
    else:
        sector_pts = 0

    score = int(max(0, min(30, count_pts + stock_pts + top3_pts + sector_pts)))

    if num_holdings < 4:
        summary = f"Endast {num_holdings} innehav ger hög känslighet mot enskilda bolag."
    elif max_stock > 30:
        summary = f"{num_holdings} innehav, men största aktien utgör {max_stock:.0f} % av portföljen."
    elif max_sector > 45:
        summary = f"{num_holdings} innehav, men hög koncentration i största branschen ({max_sector:.0f} %)."
    elif top_3 > 65:
        summary = f"{num_holdings} innehav, men Topp 3 utgör hela {top_3:.0f} % av portföljen."
    else:
        summary = f"God spridning över {num_holdings} innehav och flera branscher."

    return {
        "key": "diversification",
        "label": "Spridning & koncentration",
        "score": score,
        "max_score": 30,
        "summary": summary,
    }


def _score_risk_stability_for_horizon(
    risk_metrics: dict | None,
    horizon: str,
) -> dict:
    """
    Scores historical volatility and max drawdown (0-25 points) calibrated to the
    user's planned investment horizon:
    - '1y': Short-term volatility and drawdowns are heavily penalized.
    - '3y' / '5y': Balanced equity risk tolerances.
    - '10y+': Normal market volatility and cyclical drawdowns weigh much lighter.
    """
    volatility = risk_metrics.get("volatility") if risk_metrics else None
    max_drawdown = risk_metrics.get("max_drawdown") if risk_metrics else None

    if volatility is None or max_drawdown is None:
        return {
            "key": "risk_stability",
            "label": "Risk & stabilitet",
            "score": 12,
            "max_score": 25,
            "summary": "Otillräcklig kurshistorik för fullständig stabilitetsbedömning.",
        }

    vol = float(volatility)
    dd_abs = abs(min(0.0, float(max_drawdown)))

    if horizon == "1y":
        # Strict capital preservation thresholds for a 1-year horizon
        if vol <= 6:
            vol_pts = 13
        elif vol <= 10:
            vol_pts = 10
        elif vol <= 14:
            vol_pts = 7
        elif vol <= 18:
            vol_pts = 5
        elif vol <= 24:
            vol_pts = 3
        else:
            vol_pts = 1

        if dd_abs <= 6:
            dd_pts = 12
        elif dd_abs <= 11:
            dd_pts = 8
        elif dd_abs <= 16:
            dd_pts = 5
        elif dd_abs <= 23:
            dd_pts = 3
        elif dd_abs <= 30:
            dd_pts = 1
        else:
            dd_pts = 0

        summary = (
            f"På 1 års sikt innebär {vol:.1f} % volatilitet och {max_drawdown:.1f} % "
            "historisk nedgång en hög kortsiktig svängningsrisk."
        )

    elif horizon == "3y":
        # Moderately strict thresholds for a 3-year horizon
        if vol <= 12:
            vol_pts = 13
        elif vol <= 16:
            vol_pts = 10
        elif vol <= 20:
            vol_pts = 8
        elif vol <= 25:
            vol_pts = 5
        elif vol <= 32:
            vol_pts = 3
        else:
            vol_pts = 1

        if dd_abs <= 10:
            dd_pts = 12
        elif dd_abs <= 16:
            dd_pts = 9
        elif dd_abs <= 22:
            dd_pts = 6
        elif dd_abs <= 30:
            dd_pts = 3
        else:
            dd_pts = 1

        summary = (
            f"På 3 års sikt ger {vol:.1f} % volatilitet och {max_drawdown:.1f} % "
            "max drawdown en måttlig men kännbar svängningsrisk."
        )

    elif horizon == "10y+":
        # Forgiving thresholds on cyclical market swings for a 10+ year horizon
        if vol <= 20:
            vol_pts = 13
        elif vol <= 25:
            vol_pts = 12
        elif vol <= 30:
            vol_pts = 10
        elif vol <= 38:
            vol_pts = 7
        else:
            vol_pts = 4

        if dd_abs <= 22:
            dd_pts = 12
        elif dd_abs <= 30:
            dd_pts = 10
        elif dd_abs <= 38:
            dd_pts = 8
        elif dd_abs <= 48:
            dd_pts = 5
        else:
            dd_pts = 2

        summary = (
            f"På 10+ års sikt hinner kortsiktiga svängningar ({vol:.1f} % volatilitet, "
            f"{max_drawdown:.1f} % drawdown) normalt jämnas ut över tid."
        )

    else:
        # Default '5y': Balanced equity thresholds
        if vol <= 14:
            vol_pts = 13
        elif vol <= 18:
            vol_pts = 11
        elif vol <= 22:
            vol_pts = 9
        elif vol <= 27:
            vol_pts = 6
        elif vol <= 35:
            vol_pts = 3
        else:
            vol_pts = 1

        if dd_abs <= 12:
            dd_pts = 12
        elif dd_abs <= 18:
            dd_pts = 10
        elif dd_abs <= 24:
            dd_pts = 8
        elif dd_abs <= 32:
            dd_pts = 5
        elif dd_abs <= 40:
            dd_pts = 2
        else:
            dd_pts = 0

        if vol <= 18 and dd_abs <= 18:
            summary = f"Balanserad stabilitet ({vol:.1f} % volatilitet, {max_drawdown:.1f} % max drawdown) för 5 års sikt."
        elif vol > 25 or dd_abs > 28:
            summary = f"Tydliga svängningar ({vol:.1f} % volatilitet, {max_drawdown:.1f} % max drawdown) kräver tålamod."
        else:
            summary = f"Normala börssvängningar ({vol:.1f} % volatilitet, {max_drawdown:.1f} % max drawdown) på 5 års sikt."

    score = int(max(0, min(25, vol_pts + dd_pts)))

    return {
        "key": "risk_stability",
        "label": "Risk & stabilitet",
        "score": score,
        "max_score": 25,
        "summary": summary,
    }


def _score_risk_adjusted_return_for_horizon(
    risk_metrics: dict | None,
    performance_data: dict | None,
    horizon: str,
) -> dict:
    """
    Scores 3-year Sharpe ratio and relative return vs OMXS30 (0-25 points),
    adjusted for how reliably risk-adjusted equity returns materialize over the horizon.
    """
    sharpe = risk_metrics.get("sharpe_ratio") if risk_metrics else None
    volatility = risk_metrics.get("volatility") if risk_metrics else None

    if sharpe is None:
        return {
            "key": "risk_adjusted_return",
            "label": "Riskjusterad avkastning",
            "score": 10,
            "max_score": 25,
            "summary": "Otillräcklig kurshistorik för att beräkna Sharpe-kvot.",
        }

    # 1. Base Sharpe ratio points (0-17)
    if sharpe >= 1.5:
        sharpe_pts = 17
    elif sharpe >= 1.1:
        sharpe_pts = 15
    elif sharpe >= 0.8:
        sharpe_pts = 13
    elif sharpe >= 0.5:
        sharpe_pts = 10
    elif sharpe >= 0.2:
        sharpe_pts = 7
    elif sharpe >= 0.0:
        sharpe_pts = 5
    elif sharpe >= -0.5:
        sharpe_pts = 2
    else:
        sharpe_pts = 0

    # 2. Base relative return vs OMXS30 points (0-8)
    alpha = None
    series = performance_data.get("series", []) if performance_data else []
    if series:
        last_point = series[-1]
        if "portfolio" in last_point and "OMXS30" in last_point:
            alpha = float(last_point["portfolio"]) - float(last_point["OMXS30"])

    if alpha is None:
        alpha_pts = 4
    elif alpha >= 5.0:
        alpha_pts = 8
    elif alpha >= 1.0:
        alpha_pts = 7
    elif alpha >= -2.0:
        alpha_pts = 5
    elif alpha >= -7.0:
        alpha_pts = 3
    elif alpha >= -15.0:
        alpha_pts = 1
    else:
        alpha_pts = 0

    base_score = sharpe_pts + alpha_pts
    vol = float(volatility) if volatility is not None else 18.0

    # Adjust for horizon reliability of equity returns
    if horizon == "1y":
        discount = 6 if vol > 18 else 4 if vol > 12 else 2
        score = max(2, base_score - discount)
        summary = (
            f"Historisk Sharpe-kvot är {sharpe:.2f}, men på 1 års sikt är utfallet "
            "på börsen mycket känsligt för kortsiktigt marknadssentiment."
        )
    elif horizon == "3y":
        discount = 2 if vol > 18 else 1
        score = max(2, base_score - discount)
        if alpha is not None:
            sign = "+" if alpha > 0 else ""
            summary = f"Sharpe-kvot {sharpe:.2f} ({sign}{alpha:.1f} %-enh. mot OMXS30 på 3 år)."
        else:
            summary = f"Sharpe-kvot på {sharpe:.2f} baserat på 3-årshistorik."
    elif horizon == "10y+":
        bonus = 2 if sharpe >= 0.5 else 1 if sharpe >= 0.2 else 0
        score = min(25, base_score + bonus)
        if alpha is not None:
            sign = "+" if alpha > 0 else ""
            summary = (
                f"Sharpe-kvot {sharpe:.2f} ({sign}{alpha:.1f} %-enh. mot OMXS30) ger goda "
                "förutsättningar för ränta-på-ränta på 10+ års sikt."
            )
        else:
            summary = f"Sharpe-kvot {sharpe:.2f} gynnar långsiktig värdetillväxt över 10+ år."
    else:
        score = base_score
        if alpha is not None:
            sign = "+" if alpha > 0 else ""
            summary = f"Sharpe-kvot {sharpe:.2f} och {sign}{alpha:.1f} %-enheter mot OMXS30 under 3-årsperioden."
        else:
            summary = f"Sharpe-kvot på {sharpe:.2f} baserat på 3 års kurshistorik."

    return {
        "key": "risk_adjusted_return",
        "label": "Riskjusterad avkastning",
        "score": int(max(0, min(25, score))),
        "max_score": 25,
        "summary": summary,
    }


def _score_correlation(num_holdings: int, correlation_data: dict | None) -> dict:
    """
    Scores pairwise stock correlation (0-20 points) based on average off-diagonal
    correlation and number of highly correlated pairs (>= 0.75).
    Remains strict across all horizons since correlation reduces true diversification.
    """
    tickers = correlation_data.get("tickers", []) if correlation_data else []
    matrix = correlation_data.get("matrix", []) if correlation_data else []
    high_pairs = (
        correlation_data.get("high_correlation_pairs", [])
        if correlation_data
        else []
    )

    if num_holdings < 2 or len(tickers) < 2 or not matrix:
        return {
            "key": "correlation",
            "label": "Samvariation / Korrelation",
            "score": 5,
            "max_score": 20,
            "summary": "Samvariation kräver minst 2 innehav med överlappande kurshistorik.",
        }

    off_diag_values = []
    n = len(tickers)
    for i in range(n):
        for j in range(i + 1, n):
            off_diag_values.append(float(matrix[i][j]))

    avg_corr = sum(off_diag_values) / len(off_diag_values) if off_diag_values else 0.5

    if avg_corr <= 0.25:
        base_pts = 20
    elif avg_corr <= 0.38:
        base_pts = 18
    elif avg_corr <= 0.50:
        base_pts = 15
    elif avg_corr <= 0.62:
        base_pts = 12
    elif avg_corr <= 0.75:
        base_pts = 8
    else:
        base_pts = 4

    penalty = min(6, len(high_pairs) * 2)
    score = int(max(2, min(20, base_pts - penalty)))

    if high_pairs:
        summary = (
            f"Snittkorrelation {avg_corr:.2f} med {len(high_pairs)} starkt "
            "samvarierande aktiepar (≥ 0.75)."
        )
    elif avg_corr <= 0.40:
        summary = f"Låg snittkorrelation ({avg_corr:.2f}) ger god inbördes riskspridning."
    else:
        summary = f"Måttlig snittkorrelation ({avg_corr:.2f}) utan extremt lika aktiepar."

    return {
        "key": "correlation",
        "label": "Samvariation / Korrelation",
        "score": score,
        "max_score": 20,
        "summary": summary,
    }


def _determine_rating_label(total_score: int) -> str:
    """Maps total 0-100 score to a Swedish rating tier label."""
    if total_score >= 80:
        return "Välbalanserad portfölj"
    if total_score >= 60:
        return "Stabil grund med förbättringspotential"
    if total_score >= 40:
        return "Förhöjd risk eller koncentration"
    return "Hög riskprofil"


def _build_horizon_motivation(
    horizon: str,
    div_score: int,
    corr_score: int,
) -> str:
    """
    Generates a clear Swedish explanation tailored to the chosen planned horizon
    and whether structural concentration/correlation is holding back the score.
    """
    has_concentration_issue = div_score <= 22
    has_correlation_issue = corr_score <= 13

    if horizon == "1y":
        return (
            "På 1 års sikt straffas kurssvängningar och fallhöjd hårt eftersom en ren "
            "aktieportfölj kan tappa tydligt i värde under ett enskilt börsår."
        )

    if horizon == "3y":
        if has_concentration_issue or has_correlation_issue:
            return (
                "På 3 års sikt tål portföljen måttliga svängningar, men koncentration "
                "eller hög samvariation mellan aktier håller tillbaka betyget."
            )
        return (
            "På 3 års sikt hinner mindre marknadsdippar ofta återhämtas, men djupare "
            "konjunkturnedgångar innebär fortfarande en märkbar risk."
        )

    if horizon == "10y+":
        if has_concentration_issue and has_correlation_issue:
            return (
                "På 10+ års sikt jämnas kortsiktig volatilitet ut, men hög bransch-/bolagskoncentration "
                "och stark samvariation sänker fortfarande betyget."
            )
        if has_concentration_issue:
            return (
                "På 10+ års sikt väger kortsiktiga svängningar lätt, men koncentrationsrisken "
                "i enskilda branscher eller toppinnehav straffas lika hårt."
            )
        if has_correlation_issue:
            return (
                "På 10+ års sikt jämnas marknadssvängningar ut, men hög korrelation "
                "mellan flera innehav begränsar riskspridningen."
            )
        return (
            "På 10+ års sikt jämnas kortsiktiga kurssvängningar ut och portföljens "
            "breda riskspridning kommer till sin fulla rätt."
        )

    # Default '5y'
    if has_concentration_issue:
        return (
            "På 5 års sikt hinner normala börssvängningar jämnas ut, men jämnare "
            "fördelning mellan branscher och innehav hade höjt betyget ytterligare."
        )
    return (
        "På 5 års sikt vägs stabilitet, riskjusterad avkastning och spridning samman "
        "jämnt med god tid att hantera normala börscykler."
    )


def _determine_recommended_horizon(
    analysis_result: dict,
    risk_metrics: dict | None,
) -> str:
    """
    Derives an objective recommended minimum investment horizon from baseline
    3-year volatility, max drawdown, and portfolio concentration.
    """
    holding_weights = analysis_result.get("holding_weights", {})
    sector_distribution = analysis_result.get("sector_distribution", {})

    num_holdings = len(holding_weights)
    max_stock = max(holding_weights.values()) if holding_weights else 100.0
    max_sector = max(sector_distribution.values()) if sector_distribution else 100.0

    volatility = risk_metrics.get("volatility") if risk_metrics else None
    max_drawdown = risk_metrics.get("max_drawdown") if risk_metrics else None

    high_vol = volatility is not None and volatility > 24.0
    deep_dd = max_drawdown is not None and max_drawdown < -25.0
    high_conc = num_holdings < 4 or max_stock > 35.0 or max_sector > 60.0

    if high_vol or deep_dd or high_conc:
        return "7–10+ år"

    low_vol = volatility is not None and volatility <= 18.0
    mild_dd = max_drawdown is not None and max_drawdown >= -18.0
    good_div = num_holdings >= 6 and max_stock <= 25.0 and max_sector <= 45.0

    if low_vol and mild_dd and good_div:
        return "Minst 3–5 år"

    return "Minst 5–7 år"


def calculate_portfolio_score(
    analysis_result: dict,
    risk_metrics: dict | None = None,
    performance_data: dict | None = None,
    correlation_data: dict | None = None,
) -> dict | None:
    """
    Computes 0-100 portfolio scores across 4 planned investment horizons ('1y', '3y', '5y', '10y+')
    from a fixed 3-year historical baseline so zooming the chart never alters the score.
    Returns None when the portfolio has no holdings.
    """
    total_value = analysis_result.get("total_value", 0.0)
    holding_weights = analysis_result.get("holding_weights", {})

    if total_value <= 0 or not holding_weights:
        return None

    # Structural scores are invariant across planned investment horizons
    div_item = _score_diversification(analysis_result)
    corr_item = _score_correlation(len(holding_weights), correlation_data)

    scores_by_horizon = {}
    for horizon_key, horizon_label in HORIZON_DEFINITIONS:
        risk_item = _score_risk_stability_for_horizon(risk_metrics, horizon_key)
        return_item = _score_risk_adjusted_return_for_horizon(
            risk_metrics, performance_data, horizon_key
        )

        breakdown = [div_item, risk_item, return_item, corr_item]
        total_score = int(max(0, min(100, sum(item["score"] for item in breakdown))))
        rating_label = _determine_rating_label(total_score)
        horizon_summary = _build_horizon_motivation(
            horizon_key, div_item["score"], corr_item["score"]
        )

        scores_by_horizon[horizon_key] = {
            "horizon": horizon_key,
            "horizon_label": horizon_label,
            "total_score": total_score,
            "max_score": 100,
            "rating_label": rating_label,
            "horizon_reason": horizon_summary,
            "breakdown": breakdown,
        }

    recommended_horizon = _determine_recommended_horizon(analysis_result, risk_metrics)
    trading_days = int(risk_metrics.get("trading_days", 0)) if risk_metrics else 0
    default_entry = scores_by_horizon[DEFAULT_HORIZON]

    return {
        "default_horizon": DEFAULT_HORIZON,
        "baseline_period": "3y",
        "baseline_trading_days": trading_days,
        "recommended_horizon": recommended_horizon,
        "scores_by_horizon": scores_by_horizon,
        # Top-level default fields preserved for backwards compatibility
        "total_score": default_entry["total_score"],
        "max_score": 100,
        "rating_label": default_entry["rating_label"],
        "horizon_reason": default_entry["horizon_reason"],
        "breakdown": default_entry["breakdown"],
    }
