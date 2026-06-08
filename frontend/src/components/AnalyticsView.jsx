import React, { useContext } from "react";
import { AppContext } from "../context/AppContext";

export const AnalyticsView = () => {
  const { tasks } = useContext(AppContext);

  // 1. Calculations
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "done").length;
  const inProgress = tasks.filter((t) => t.status === "inprogress").length;
  const todo = tasks.filter((t) => t.status === "todo").length;
  const review = tasks.filter((t) => t.status === "review").length;
  
  const pending = total - completed;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const priorityHigh = tasks.filter((t) => t.priority === "high").length;
  const priorityMedium = tasks.filter((t) => t.priority === "medium").length;
  const priorityLow = tasks.filter((t) => t.priority === "low").length;

  // Donut Chart calculations (SVG circle math)
  // radius = 50, circumference = 2 * PI * 50 = 314.16
  const circ = 314.16;
  const dataPoints = [
    { count: todo, color: "var(--color-todo)", label: "To Do" },
    { count: inProgress, color: "var(--color-inprogress)", label: "In Progress" },
    { count: review, color: "var(--color-review)", label: "In Review" },
    { count: completed, color: "var(--color-done)", label: "Done" }
  ].filter(p => p.count > 0);

  const totalPoints = dataPoints.reduce((sum, p) => sum + p.count, 0);

  // Bar Chart calculations (SVG bar heights)
  const maxPriorityCount = Math.max(priorityHigh, priorityMedium, priorityLow, 1);
  const chartHeight = 150;
  
  const getBarHeight = (count) => {
    return (count / maxPriorityCount) * chartHeight;
  };

  // Render variables for Donut
  let accumulatedPercent = 0;

  return (
    <div className="analytics-dashboard">
      {/* Cards Row */}
      <div className="stats-overview-grid">
        <div className="stat-card glass-panel">
          <div className="stat-icon-wrap total">📋</div>
          <div className="stat-meta">
            <span className="stat-label">Total Tasks</span>
            <span className="stat-value">{total}</span>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon-wrap completed">✓</div>
          <div className="stat-meta">
            <span className="stat-label">Completed</span>
            <span className="stat-value">{completed}</span>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon-wrap pending">⏳</div>
          <div className="stat-meta">
            <span className="stat-label">Pending</span>
            <span className="stat-value">{pending}</span>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon-wrap efficiency">📈</div>
          <div className="stat-meta">
            <span className="stat-label">Velocity</span>
            <span className="stat-value">{completionRate}%</span>
          </div>
        </div>
      </div>

      {/* SVG Charts Area */}
      <div className="charts-grid">
        {/* Donut Chart: Status Distribution */}
        <div className="chart-card glass-panel">
          <h3 className="chart-title">Status Distribution</h3>
          {total > 0 ? (
            <div className="chart-container" style={{ flexDirection: "column" }}>
              <svg width="180" height="180" viewBox="0 0 140 140" className="svg-chart">
                <circle
                  cx="70"
                  cy="70"
                  r="50"
                  fill="transparent"
                  stroke="rgba(255, 255, 255, 0.03)"
                  strokeWidth="15"
                />
                {dataPoints.map((dp, idx) => {
                  const percent = dp.count / totalPoints;
                  const strokeLength = percent * circ;
                  const strokeOffset = circ - strokeLength + (accumulatedPercent / totalPoints) * circ;
                  accumulatedPercent += dp.count;
                  
                  return (
                    <circle
                      key={idx}
                      cx="70"
                      cy="70"
                      r="50"
                      fill="transparent"
                      stroke={dp.color}
                      strokeWidth="15"
                      strokeDasharray={`${strokeLength} ${circ}`}
                      strokeDashoffset={-strokeOffset}
                      transform="rotate(-90 70 70)"
                      strokeLinecap="round"
                      style={{ transition: "stroke-dashoffset 0.8s ease" }}
                    />
                  );
                })}
                {/* Center Text */}
                <text
                  x="70"
                  y="68"
                  textAnchor="middle"
                  dy=".3em"
                  fill="white"
                  fontFamily="var(--font-headings)"
                  fontSize="1.1rem"
                  fontWeight="700"
                >
                  {completionRate}%
                </text>
                <text
                  x="70"
                  y="84"
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize="0.55rem"
                  fontWeight="600"
                  letterSpacing="1"
                >
                  DONE
                </text>
              </svg>

              <div className="chart-legend" style={{ marginTop: "24px" }}>
                <div className="legend-item">
                  <span className="legend-color" style={{ backgroundColor: "var(--color-todo)" }}></span>
                  <span>To Do ({todo})</span>
                </div>
                <div className="legend-item">
                  <span className="legend-color" style={{ backgroundColor: "var(--color-inprogress)" }}></span>
                  <span>In Progress ({inProgress})</span>
                </div>
                <div className="legend-item">
                  <span className="legend-color" style={{ backgroundColor: "var(--color-review)" }}></span>
                  <span>In Review ({review})</span>
                </div>
                <div className="legend-item">
                  <span className="legend-color" style={{ backgroundColor: "var(--color-done)" }}></span>
                  <span>Done ({completed})</span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)" }}>
              No data available
            </div>
          )}
        </div>

        {/* Bar Chart: Task Priority */}
        <div className="chart-card glass-panel">
          <h3 className="chart-title">Tasks by Priority</h3>
          {total > 0 ? (
            <div className="chart-container" style={{ flexDirection: "column" }}>
              <svg width="260" height="180" viewBox="0 0 260 180" className="svg-chart">
                {/* Grid Lines */}
                <line x1="40" y1="20" x2="240" y2="20" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="1" />
                <line x1="40" y1="85" x2="240" y2="85" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="1" />
                <line x1="40" y1="150" x2="240" y2="150" stroke="rgba(255,255,255, 0.08)" strokeWidth="1" />

                {/* Bars */}
                {/* Low Priority */}
                <rect
                  x="65"
                  y={150 - getBarHeight(priorityLow)}
                  width="25"
                  height={getBarHeight(priorityLow)}
                  fill="var(--color-low)"
                  rx="4"
                  opacity="0.85"
                />
                <text x="77.5" y={140 - getBarHeight(priorityLow)} textAnchor="middle" fill="white" fontSize="0.75rem" fontWeight="600">
                  {priorityLow}
                </text>

                {/* Medium Priority */}
                <rect
                  x="125"
                  y={150 - getBarHeight(priorityMedium)}
                  width="25"
                  height={getBarHeight(priorityMedium)}
                  fill="var(--color-medium)"
                  rx="4"
                  opacity="0.85"
                />
                <text x="137.5" y={140 - getBarHeight(priorityMedium)} textAnchor="middle" fill="white" fontSize="0.75rem" fontWeight="600">
                  {priorityMedium}
                </text>

                {/* High Priority */}
                <rect
                  x="185"
                  y={150 - getBarHeight(priorityHigh)}
                  width="25"
                  height={getBarHeight(priorityHigh)}
                  fill="var(--color-high)"
                  rx="4"
                  opacity="0.85"
                />
                <text x="197.5" y={140 - getBarHeight(priorityHigh)} textAnchor="middle" fill="white" fontSize="0.75rem" fontWeight="600">
                  {priorityHigh}
                </text>

                {/* X-axis labels */}
                <text x="77.5" y="168" textAnchor="middle" fill="var(--text-secondary)" fontSize="0.75rem" fontWeight="500">
                  Low
                </text>
                <text x="137.5" y="168" textAnchor="middle" fill="var(--text-secondary)" fontSize="0.75rem" fontWeight="500">
                  Medium
                </text>
                <text x="197.5" y="168" textAnchor="middle" fill="var(--text-secondary)" fontSize="0.75rem" fontWeight="500">
                  High
                </text>
              </svg>

              <div className="chart-legend" style={{ marginTop: "24px" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  High-priority items require immediate attention.
                </span>
              </div>
            </div>
          ) : (
            <div style={{ padding: "60px 0", textAlign: "center", color: "var(--text-muted)" }}>
              No data available
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
