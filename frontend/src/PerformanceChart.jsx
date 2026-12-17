import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";

// High-contrast color palette for individual stock comparison lines
const STOCK_COLORS = [
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
  "#84cc16",
  "#f97316",
  "#14b8a6",
  "#6366f1",
];

// Format percentage values with explicit +/- sign for tooltips
const formatPercent = (value) => {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  const sign = value > 0 ? "+" : "";
  return `${sign}${Number(value).toFixed(1)} %`;
};

// Format ISO date string (YYYY-MM-DD) into short Swedish month label for X-axis
const formatAxisDate = (dateStr) => {
  if (!dateStr) return "";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("sv-SE", { month: "short", year: "2-digit" });
};

// Custom Recharts tooltip showing date and percentage return for all active lines
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const sortedEntries = [...payload].sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  return (
    <div className="perf-tooltip">
      <div className="perf-tooltip-date">{label}</div>
      <div className="perf-tooltip-list">
        {sortedEntries.map((entry) => (
          <div key={entry.dataKey} className="perf-tooltip-row">
            <span className="perf-tooltip-name">
              <span
                className="perf-tooltip-dot"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <strong
              className={`perf-tooltip-val ${
                entry.value > 0
                  ? "risk-positive"
                  : entry.value < 0
                  ? "risk-negative"
                  : ""
              }`}
            >
              {formatPercent(entry.value)}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function PerformanceChart({ performance, periodLabel = "1 år" }) {
  const [showPortfolio, setShowPortfolio] = useState(true);
  const [showBenchmark, setShowBenchmark] = useState(true);
  const [selectedTickers, setSelectedTickers] = useState([]);

  const series = performance?.series || [];
  const tickers = performance?.tickers || [];

  if (series.length < 2) {
    return null;
  }

  const hasBenchmark = Object.prototype.hasOwnProperty.call(series[0], "OMXS30");

  // Pick evenly spaced unique YYYY-MM ticks so labels never duplicate or crowd
  const allMonthStarts = [];
  let lastMonthKey = "";
  for (const point of series) {
    const monthKey = point.date ? point.date.slice(0, 7) : "";
    if (monthKey && monthKey !== lastMonthKey) {
      allMonthStarts.push(point.date);
      lastMonthKey = monthKey;
    }
  }
  const tickStep =
    allMonthStarts.length > 36 ? 6 : allMonthStarts.length > 18 ? 3 : 1;
  const monthTicks = allMonthStarts.filter((_, idx) => idx % tickStep === 0);

  // Toggle an individual stock line on or off
  const toggleTicker = (ticker) => {
    setSelectedTickers((prev) =>
      prev.includes(ticker)
        ? prev.filter((item) => item !== ticker)
        : [...prev, ticker]
    );
  };

  // Reset chart back to default view (Portfolio vs OMXS30)
  const handleReset = () => {
    setShowPortfolio(true);
    setShowBenchmark(true);
    setSelectedTickers([]);
  };

  const getStockColor = (ticker) => {
    const index = tickers.indexOf(ticker);
    return STOCK_COLORS[index % STOCK_COLORS.length];
  };

  const hasCustomSelection =
    selectedTickers.length > 0 || !showPortfolio || (hasBenchmark && !showBenchmark);

  return (
    <div className="analysis-card performance-card">
      <div className="performance-header">
        <div>
          <h4>Portföljens utveckling vs OMXS30 ({periodLabel})</h4>
          <p className="performance-subtitle">
            Kumulativ avkastning i procent från samma startdatum. Klicka på enskilda
            aktier nedan för att jämföra.
          </p>
        </div>

        {hasCustomSelection && (
          <button
            type="button"
            className="btn-clear-selection"
            onClick={handleReset}
          >
            Rensa val
          </button>
        )}
      </div>

      {/* Interactive series filter pills */}
      <div className="chart-filters" role="group" aria-label="Välj serier i grafen">
        <button
          type="button"
          className={`filter-pill ${showPortfolio ? "active primary" : ""}`}
          onClick={() => setShowPortfolio((prev) => !prev)}
        >
          <span className="pill-dot" style={{ backgroundColor: "#2563eb" }} />
          Din portfölj
        </button>

        {hasBenchmark && (
          <button
            type="button"
            className={`filter-pill ${showBenchmark ? "active benchmark" : ""}`}
            onClick={() => setShowBenchmark((prev) => !prev)}
          >
            <span className="pill-dot pill-dot-dashed" />
            OMXS30
          </button>
        )}

        {tickers.length > 0 && <span className="filter-divider" aria-hidden="true" />}

        {tickers.map((ticker) => {
          const isSelected = selectedTickers.includes(ticker);
          const color = getStockColor(ticker);
          return (
            <button
              key={ticker}
              type="button"
              className={`filter-pill ${isSelected ? "active" : ""}`}
              style={
                isSelected
                  ? { borderColor: color, backgroundColor: "#ffffff", color: "#0f172a" }
                  : undefined
              }
              onClick={() => toggleTicker(ticker)}
            >
              <span
                className="pill-dot"
                style={{ backgroundColor: isSelected ? color : "#cbd5e1" }}
              />
              {ticker}
            </button>
          );
        })}
      </div>

      {/* Responsive line chart */}
      <div className="performance-chart-container">
        <ResponsiveContainer width="100%" height={320}>
          <LineChart
            data={series}
            margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="date"
              ticks={monthTicks}
              tickFormatter={formatAxisDate}
              tick={{ fontSize: 12, fill: "#64748b" }}
              axisLine={{ stroke: "#e2e8f0" }}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={(val) => `${val > 0 ? "+" : ""}${val} %`}
              tick={{ fontSize: 12, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              width={58}
            />
            <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
            <Tooltip content={<CustomTooltip />} />

            {showPortfolio && (
              <Line
                type="monotone"
                dataKey="portfolio"
                name="Din portfölj"
                stroke="#2563eb"
                strokeWidth={2.6}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            )}

            {hasBenchmark && showBenchmark && (
              <Line
                type="monotone"
                dataKey="OMXS30"
                name="OMXS30"
                stroke="#64748b"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            )}

            {selectedTickers.map((ticker) => (
              <Line
                key={ticker}
                type="monotone"
                dataKey={ticker}
                name={ticker}
                stroke={getStockColor(ticker)}
                strokeWidth={1.85}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default PerformanceChart;
