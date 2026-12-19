import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

// Format SEK amount cleanly in Swedish locale without unnecessary decimals
const formatSek = (value) => {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  return `${Math.round(value).toLocaleString("sv-SE")} kr`;
};

// Format compact Y-axis ticks (e.g., 12k kr)
const formatCompactSek = (value) => {
  if (value >= 1000) {
    const k = value / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k kr`;
  }
  return `${value} kr`;
};

// Custom tooltip for the historical annual dividends bar chart
function DividendTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="perf-tooltip">
      <div className="perf-tooltip-date">År {label}</div>
      <div className="perf-tooltip-row">
        <span className="perf-tooltip-name">
          <span
            className="perf-tooltip-dot"
            style={{ backgroundColor: "#10b981" }}
          />
          Beräknad utdelning
        </span>
        <strong className="perf-tooltip-val">
          {formatSek(payload[0].value)}
        </strong>
      </div>
    </div>
  );
}

function DividendAnalysis({ dividends }) {
  if (!dividends || dividends.total_holdings_count === 0) {
    return null;
  }

  const holdings = dividends.holdings || [];
  const annualHistory = dividends.annual_history || [];
  const hasHistory = annualHistory.some((item) => item.amount > 0);

  return (
    <div className="analysis-card dividend-card">
      <div className="dividend-header">
        <div>
          <h4>Utdelningsanalys</h4>
          <p className="dividend-subtitle">
            Baserad på faktiska utdelningar senaste 12 månaderna (TTM) och nuvarande
            antal aktier. Direktavkastning visar utdelning i förhållande till dagens
            aktiekurs – inte totalavkastning inklusive kursrörelser.
          </p>
        </div>
      </div>

      {/* Top 3 dividend KPI boxes */}
      <div className="dividend-kpi-grid">
        <div className="risk-metric-box">
          <span className="risk-label">Portföljens direktavkastning</span>
          <strong className="risk-value risk-positive">
            {dividends.portfolio_yield.toFixed(2)} %
          </strong>
          <span className="risk-hint">Viktad mot nuvarande marknadsvärde</span>
        </div>

        <div className="risk-metric-box">
          <span className="risk-label">Beräknad årsutdelning</span>
          <strong className="risk-value">
            {formatSek(dividends.total_annual_dividend)}
          </strong>
          <span className="risk-hint">
            ca {formatSek(dividends.monthly_average_dividend)} / mån
          </span>
        </div>

        <div className="risk-metric-box">
          <span className="risk-label">Utdelande bolag</span>
          <strong className="risk-value">
            {dividends.dividend_paying_count} av {dividends.total_holdings_count}
          </strong>
          <span className="risk-hint">Aktier med utdelning senaste 12 mån</span>
        </div>
      </div>

      {/* Two-column detail section: per-stock table + 5-year historical bar chart */}
      <div className="dividend-content-grid">
        {/* Per-stock dividend breakdown */}
        <div className="dividend-table-section">
          <div className="table-heading-row">
            <h5>Utdelning per aktie (12 mån)</h5>
            <span className="mobile-scroll-hint">← Svep i sidled →</span>
          </div>
          <div className="dividend-table-wrapper">
            <table className="dividend-table">
              <thead>
                <tr>
                  <th>Aktie</th>
                  <th className="num">Utd./aktie</th>
                  <th className="num">Direktavk.</th>
                  <th className="num">Årsutdelning</th>
                  <th className="num">Andel</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((item) => (
                  <tr key={item.ticker}>
                    <td>
                      <div className="div-stock-name">{item.name}</div>
                      <div className="div-stock-ticker">
                        {item.ticker.replace(/\.ST$/i, "")}
                      </div>
                    </td>
                    <td className="num">
                      {item.dividend_per_share > 0
                        ? `${item.dividend_per_share.toFixed(2)} kr`
                        : "–"}
                    </td>
                    <td className="num">
                      {item.dividend_yield > 0 ? (
                        <span className="div-yield-pill">
                          {item.dividend_yield.toFixed(2)} %
                        </span>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="num div-strong">
                      {item.annual_dividend > 0
                        ? formatSek(item.annual_dividend)
                        : "–"}
                    </td>
                    <td className="num div-muted">
                      {item.share_of_dividends > 0
                        ? `${item.share_of_dividends} %`
                        : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5-year historical annual dividend bar chart */}
        <div className="dividend-chart-section">
          <h5>Historisk årsutdelning (5 år)</h5>
          <p className="dividend-chart-hint">
            Visar vad nuvarande antal aktier hade gett i utdelning per kalenderår.
          </p>
          {hasHistory ? (
            <div className="dividend-chart-container">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={annualHistory}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e2e8f0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatCompactSek}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                  />
                  <Tooltip
                    content={<DividendTooltip />}
                    cursor={{ fill: "#f1f5f9" }}
                  />
                  <Bar
                    dataKey="amount"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="analysis-empty">
              Ingen historisk utdelningsdata tillgänglig för nuvarande innehav.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default DividendAnalysis;
