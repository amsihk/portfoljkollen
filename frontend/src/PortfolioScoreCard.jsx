import { useState } from "react";

const HORIZON_OPTIONS = [
  { key: "1y", label: "1 år" },
  { key: "3y", label: "3 år" },
  { key: "5y", label: "5 år" },
  { key: "10y+", label: "10+ år" },
];

// Determine accent color palette based on total 0-100 score tier
const getScoreTheme = (score) => {
  if (score >= 80) {
    return {
      stroke: "#16a34a",
      badgeBg: "#dcfce7",
      badgeText: "#15803d",
    };
  }
  if (score >= 60) {
    return {
      stroke: "#2563eb",
      badgeBg: "#dbeafe",
      badgeText: "#1d4ed8",
    };
  }
  if (score >= 40) {
    return {
      stroke: "#d97706",
      badgeBg: "#fef3c7",
      badgeText: "#b45309",
    };
  }
  return {
    stroke: "#dc2626",
    badgeBg: "#fee2e2",
    badgeText: "#b91c1c",
  };
};

// Pick progress bar fill color for each sub-score ratio
const getSubBarColor = (ratio) => {
  if (ratio >= 0.75) return "#16a34a";
  if (ratio >= 0.55) return "#2563eb";
  if (ratio >= 0.35) return "#f59e0b";
  return "#dc2626";
};

function PortfolioScoreCard({ scoreData }) {
  const [selectedHorizon, setSelectedHorizon] = useState(
    scoreData?.default_horizon || "5y"
  );

  if (!scoreData) {
    return null;
  }

  // Pick the pre-calculated score entry for the chosen horizon instantaneously
  const horizonMap = scoreData.scores_by_horizon;
  const activeEntry =
    (horizonMap && horizonMap[selectedHorizon]) || scoreData;

  const {
    total_score,
    max_score = 100,
    rating_label,
    horizon_reason,
    breakdown = [],
  } = activeEntry;

  const recommendedHorizon = scoreData.recommended_horizon;
  const baselineDays = scoreData.baseline_trading_days;

  const theme = getScoreTheme(total_score);

  // SVG circular gauge geometry
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const clampedRatio = Math.max(0, Math.min(1, total_score / max_score));
  const strokeDashoffset = circumference * (1 - clampedRatio);

  // Accurate footnote when a younger stock limits overlapping history to < 3 years
  const baselineFootnote =
    baselineDays && baselineDays > 0 && baselineDays < 500
      ? `Baserat på ${baselineDays} börsdagars gemensam historik (ändras ej av periodvalet för graferna).`
      : "Baserat på 3 års historisk portföljdata";

  return (
    <div className="analysis-card score-card">
      <div className="score-card-layout">
        {/* Left side: Circular gauge, planned horizon switcher, motivation & footnote */}
        <div className="score-overview">
          <div className="score-main-row">
            <div
              className="score-ring-wrapper"
              aria-label={`Portföljbetyg ${total_score} av ${max_score}`}
            >
              <svg
                className="score-ring-svg"
                width="120"
                height="120"
                viewBox="0 0 120 120"
              >
                <circle
                  className="score-ring-track"
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="10"
                />
                <circle
                  className="score-ring-progress"
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={theme.stroke}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div className="score-ring-center">
                <strong className="score-number">{total_score}</strong>
                <span className="score-max">/ {max_score}</span>
              </div>
            </div>

            <div className="score-title-group">
              <span className="score-eyebrow">Sammanvägt portföljbetyg</span>
              <span
                className="score-rating-badge"
                style={{
                  backgroundColor: theme.badgeBg,
                  color: theme.badgeText,
                }}
              >
                {rating_label}
              </span>
              {recommendedHorizon && (
                <span className="score-rec-inline">
                  Rekommenderad horisont:{" "}
                  <strong>{recommendedHorizon}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Interactive local horizon selector */}
          <div className="horizon-box">
            <div className="horizon-selector-row">
              <span className="horizon-label">Min planerade sparhorisont</span>
              {horizonMap && (
                <div
                  className="horizon-pills"
                  role="group"
                  aria-label="Min planerade sparhorisont"
                >
                  {HORIZON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      className={`horizon-pill-btn ${
                        selectedHorizon === opt.key ? "active" : ""
                      }`}
                      onClick={() => setSelectedHorizon(opt.key)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="horizon-reason">{horizon_reason}</p>
          </div>

          <p className="score-baseline-footnote">{baselineFootnote}</p>
        </div>

        {/* Right side: 4 transparent sub-score breakdown items */}
        <div className="score-breakdown-grid">
          {breakdown.map((item) => {
            const ratio = item.max_score > 0 ? item.score / item.max_score : 0;
            const barColor = getSubBarColor(ratio);
            return (
              <div key={item.key} className="score-sub-item">
                <div className="score-sub-header">
                  <span className="score-sub-label">{item.label}</span>
                  <strong className="score-sub-points">
                    {item.score} <span>/ {item.max_score} p</span>
                  </strong>
                </div>
                <div className="score-sub-track">
                  <div
                    className="score-sub-fill"
                    style={{
                      width: `${Math.round(ratio * 100)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
                <p className="score-sub-summary">{item.summary}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default PortfolioScoreCard;
