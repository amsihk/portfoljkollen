import "./PortfolioAnalysis.css";

function PortfolioAnalysis({ analysis, isLoading }) {
  if (isLoading) {
    return <p className="loading-text">Analyserar portföljen...</p>;
  }

  if (!analysis) {
    return null;
  }

  const riskMetrics = analysis.risk_metrics;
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
    <div className="analysis-section">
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

      {/* Risk metrics card (1-year historical analysis vs OMXS30) */}
      {riskMetrics && riskMetrics.trading_days > 0 && (
        <div className="analysis-card risk-card">
          <div className="risk-header">
            <h4>Riskanalys (1 år)</h4>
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
          <h4>Aktievikter</h4>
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

      {/* Correlation Matrix Heatmap */}
      <div className="analysis-card correlation-card">
        <div className="correlation-header">
          <div>
            <h4>Korrelationsmatris (1 år)</h4>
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
