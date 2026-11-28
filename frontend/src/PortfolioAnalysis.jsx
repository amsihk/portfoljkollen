import "./PortfolioAnalysis.css";

function PortfolioAnalysis({ analysis, isLoading }) {
  if (isLoading) {
    return <p className="loading-text">Analyserar portföljen...</p>;
  }

  if (!analysis) {
    return null;
  }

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
      <h3>Portföljanalys</h3>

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
            <p>Ingen branschdata tillgänglig.</p>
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
            <p>Inga innehav att vikta.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default PortfolioAnalysis;