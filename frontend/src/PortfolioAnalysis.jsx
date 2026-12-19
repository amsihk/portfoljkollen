import PortfolioScoreCard from "./PortfolioScoreCard";
import PerformanceChart from "./PerformanceChart";
import DividendAnalysis from "./DividendAnalysis";
import AnalysisGuide from "./AnalysisGuide";
import "./PortfolioAnalysis.css";

const PERIOD_OPTIONS = [
  { value: "6mo", label: "6 mån" },
  { value: "1y", label: "1 år" },
  { value: "3y", label: "3 år" },
  { value: "5y", label: "5 år" },
];

function PortfolioAnalysis({
  analysis,
  isLoading,
  period = "1y",
  onPeriodChange,
}) {
  const activePeriodLabel =
    PERIOD_OPTIONS.find((opt) => opt.value === period)?.label || "1 år";

  if (isLoading && !analysis) {
    return <p className="loading-text">Analyserar portföljen...</p>;
  }

  if (!analysis) {
    return null;
  }

  const riskMetrics = analysis.risk_metrics;
  const concentration = analysis.concentration;
  const correlation = analysis.correlation;
  const hasCorrelation =
    correlation &&
    Array.isArray(correlation.tickers) &&
    correlation.tickers.length >= 2 &&
    Array.isArray(correlation.matrix);

  // Format numeric risk values safely when data is missing
  const formatMetric = (value, suffix = "") => {
    if (value === null || value === undefined) return "–";
    return `${value}${suffix}`;
  };

  // Strip the ".ST" exchange suffix for cleaner matrix labels
  const formatTickerLabel = (ticker) => ticker.replace(/\.ST$/i, "");

  // Map correlation coefficient to a subtle fintech heatmap style class
  const getCorrelationCellClass = (value, isDiagonal) => {
    if (isDiagonal) return "corr-cell corr-diagonal";
    if (value >= 0.75) return "corr-cell corr-very-high";
    if (value >= 0.45) return "corr-cell corr-moderate-high";
    if (value >= 0.15) return "corr-cell corr-neutral";
    if (value > -0.15) return "corr-cell corr-low";
    return "corr-cell corr-negative";
  };

  // Sort sectors from largest to smallest percentage
  const sortedSectors = Object.entries(analysis.sector_distribution || {}).sort(
    ([, a], [, b]) => b - a
  );

  // Sort holding weights from largest to smallest percentage
  const sortedWeights = Object.entries(analysis.holding_weights || {}).sort(
    ([, a], [, b]) => b - a
  );

  return (
    <div className={`analysis-section ${isLoading ? "analysis-refreshing" : ""}`}>
      {/* Top toolbar with historical period selector */}
      <div className="analysis-toolbar">
        <div className="analysis-toolbar-info">
          <span className="toolbar-label">Analysperiod</span>
          {isLoading && (
            <span className="toolbar-loading">Uppdaterar data...</span>
          )}
        </div>
        {onPeriodChange && (
          <div
            className="period-selector"
            role="group"
            aria-label="Välj historisk analysperiod"
          >
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`period-btn ${
                  period === option.value ? "active" : ""
                }`}
                disabled={isLoading}
                onClick={() => onPeriodChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible glossary / explanation of all financial metrics */}
      <AnalysisGuide />

      {/* Overall 0-100 Portfolio Score & Recommended Horizon */}
      {analysis.score && <PortfolioScoreCard scoreData={analysis.score} />}

      {/* Insights / Risk Alerts */}
      {analysis.insights && analysis.insights.length > 0 && (
        <div className="insights-list">
          {analysis.insights.map((insight, index) => (
            <div key={index} className={`insight-card insight-${insight.type}`}>
              <strong>{insight.title}</strong>
              <p>{insight.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Historical performance chart vs OMXS30 */}
      {analysis.performance && analysis.performance.series?.length >= 2 && (
        <PerformanceChart
          performance={analysis.performance}
          periodLabel={activePeriodLabel}
        />
      )}

      {/* Risk metrics card (historical analysis vs OMXS30) */}
      {riskMetrics && riskMetrics.trading_days > 0 && (
        <div className="analysis-card risk-card">
          <div className="risk-header">
            <h4>Riskanalys ({activePeriodLabel})</h4>
            <span className="risk-subtitle">
              Jämfört med OMXS30 · {riskMetrics.trading_days} börsdagar
            </span>
          </div>

          <div className="risk-grid">
            <div className="risk-metric-box">
              <span className="risk-label">Volatilitet</span>
              <strong className="risk-value">
                {formatMetric(riskMetrics.volatility, " %")}
              </strong>
              <span className="risk-hint">Årlig svängning</span>
            </div>

            <div className="risk-metric-box">
              <span className="risk-label">Beta</span>
              <strong className="risk-value">
                {formatMetric(riskMetrics.beta)}
              </strong>
              <span className="risk-hint">Känslighet mot OMXS30</span>
            </div>

            <div className="risk-metric-box">
              <span className="risk-label">Max Drawdown</span>
              <strong className="risk-value risk-negative">
                {formatMetric(riskMetrics.max_drawdown, " %")}
              </strong>
              <span className="risk-hint">Största fall topp–botten</span>
            </div>

            <div className="risk-metric-box">
              <span className="risk-label">Sharpe-kvot</span>
              <strong
                className={`risk-value ${
                  riskMetrics.sharpe_ratio >= 1 ? "risk-positive" : ""
                }`}
              >
                {formatMetric(riskMetrics.sharpe_ratio)}
              </strong>
              <span className="risk-hint">Riskjusterad avkastning</span>
            </div>
          </div>
        </div>
      )}

      {/* Two-column row for Sector Distribution and Individual Holding Weights */}
      <div className="analysis-grid">
        {/* Sector Distribution */}
        <div className="analysis-card">
          <h4>Branschfördelning</h4>
          {sortedSectors.length > 0 ? (
            <div className="bar-list">
              {sortedSectors.map(([sector, percent]) => (
                <div key={sector} className="bar-item">
                  <div className="bar-header">
                    <span>{sector}</span>
                    <strong>{percent} %</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill sector-fill"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="analysis-empty">Ingen branschdata tillgänglig.</p>
          )}
        </div>

        {/* Individual Holding Weights */}
        <div className="analysis-card">
          <div className="weights-card-header">
            <h4>Aktievikter</h4>
            {concentration && sortedWeights.length >= 2 && (
              <div className="concentration-badges">
                <span className="concentration-pill">
                  Topp 3: <strong>{concentration.top_3} %</strong>
                </span>
                {sortedWeights.length >= 4 && (
                  <span className="concentration-pill">
                    Topp 5: <strong>{concentration.top_5} %</strong>
                  </span>
                )}
              </div>
            )}
          </div>
          {sortedWeights.length > 0 ? (
            <div className="bar-list">
              {sortedWeights.map(([ticker, percent]) => (
                <div key={ticker} className="bar-item">
                  <div className="bar-header">
                    <span>{ticker}</span>
                    <strong>{percent} %</strong>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill weight-fill"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="analysis-empty">Inga innehav att vikta.</p>
          )}
        </div>
      </div>

      {/* Dividend Analysis Card (TTM yield, per-stock table, 5y history chart) */}
      {analysis.dividends && (
        <DividendAnalysis dividends={analysis.dividends} />
      )}

      {/* Correlation Matrix Heatmap */}
      <div className="analysis-card correlation-card">
        <div className="correlation-header">
          <div>
            <h4>Korrelationsmatris ({activePeriodLabel})</h4>
            <p className="correlation-description">
              Visar hur aktierna historiskt rört sig i förhållande till varandra:
              <strong> +1</strong> = rör sig helt lika, <strong>0</strong> = inget
              tydligt samband, <strong>−1</strong> = rör sig helt motsatt.
            </p>
          </div>
          {hasCorrelation && (
            <div className="correlation-legend" aria-label="Färgförklaring">
              <span className="legend-item">
                <span className="legend-swatch corr-very-high" /> ≥ 0,75 Hög
              </span>
              <span className="legend-item">
                <span className="legend-swatch corr-moderate-high" /> Måttlig
              </span>
              <span className="legend-item">
                <span className="legend-swatch corr-low" /> Låg / Negativ
              </span>
            </div>
          )}
        </div>

        {hasCorrelation ? (
          <>
            <span className="mobile-scroll-hint mobile-scroll-hint-block">
              ← Svep i sidled för att se hela matrisen →
            </span>
            <div className="correlation-table-wrapper">
            <table className="correlation-table">
              <thead>
                <tr>
                  <th className="corr-corner">Aktie</th>
                  {correlation.tickers.map((ticker) => (
                    <th key={ticker} title={ticker}>
                      {formatTickerLabel(ticker)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlation.tickers.map((rowTicker, rowIndex) => (
                  <tr key={rowTicker}>
                    <th scope="row" className="corr-row-header" title={rowTicker}>
                      {formatTickerLabel(rowTicker)}
                    </th>
                    {correlation.matrix[rowIndex].map((value, colIndex) => {
                      const isDiagonal = rowIndex === colIndex;
                      const colTicker = correlation.tickers[colIndex];
                      return (
                        <td
                          key={colTicker}
                          className={getCorrelationCellClass(value, isDiagonal)}
                          title={`${formatTickerLabel(rowTicker)} vs ${formatTickerLabel(
                            colTicker
                          )}: ${value.toFixed(2)}`}
                        >
                          {value.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        ) : (
          <p className="analysis-empty">
            Lägg till minst två aktier med historisk kursdata för att se
            korrelationsmatrisen.
          </p>
        )}
      </div>
    </div>
  );
}

export default PortfolioAnalysis;
