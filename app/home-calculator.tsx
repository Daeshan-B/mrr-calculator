"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type MetricTone = "default" | "positive" | "warning";

type Metric = {
  label: string;
  value: string;
  tone?: MetricTone;
};

type ProjectionPoint = {
  month: number;
  customers: number;
  mrr: number;
  profit: number;
  cumulativeRevenue: number;
};

type CalculatorMode = "forward" | "reverse";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

function formatCurrency(value: number) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatNumber(value: number, decimals = 1) {
  const safeValue = Number.isFinite(value) ? value : 0;

  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(safeValue);
}

function parseNumber(value: string, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function buildLinePath(
  points: ProjectionPoint[],
  getX: (point: ProjectionPoint) => number,
  getY: (point: ProjectionPoint) => number
) {
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${getX(point)} ${getY(point)}`)
    .join(" ");
}

export default function HomeCalculator() {
  const [mode, setMode] = useState<CalculatorMode>("forward");
  const [subscriptionPrice, setSubscriptionPrice] = useState("49");
  const [monthlyCosts, setMonthlyCosts] = useState("1200");
  const [customers, setCustomers] = useState("75");
  const [churnRate, setChurnRate] = useState("4");
  const [newSignupsPerMonth, setNewSignupsPerMonth] = useState("6");
  const [averageSubscriptionTime, setAverageSubscriptionTime] = useState("18");
  const [targetMrr, setTargetMrr] = useState("10000");
  const [projectionHorizon, setProjectionHorizon] = useState(24);
  const [selectedMonth, setSelectedMonth] = useState(10);

  const price = Math.max(0, parseNumber(subscriptionPrice));
  const costs = Math.max(0, parseNumber(monthlyCosts));
  const customerCount = Math.max(0, parseNumber(customers));
  const churnPercent = clamp(parseNumber(churnRate), 0, 100);
  const newSignups = Math.max(0, parseNumber(newSignupsPerMonth));
  const averageMonths = Math.max(1, parseNumber(averageSubscriptionTime, 12));
  const targetMrrValue = Math.max(0, parseNumber(targetMrr));
  const retentionRate = 1 - churnPercent / 100;
  const tenureRetentionRate = Math.max(0, 1 - 1 / averageMonths);
  const effectiveRetentionRate = clamp(
    retentionRate * tenureRetentionRate,
    0,
    1
  );
  const horizon = clamp(Math.round(projectionHorizon), 12, 24);

  const projection = useMemo<ProjectionPoint[]>(() => {
    let cumulativeRevenue = 0;
    let activeCustomers = customerCount;

    return Array.from({ length: horizon }, (_, index) => {
      const month = index + 1;
      if (index > 0) {
        activeCustomers = activeCustomers * effectiveRetentionRate + newSignups;
      }

      const projectedMrr = activeCustomers * price;
      cumulativeRevenue += projectedMrr;

      return {
        month,
        customers: activeCustomers,
        mrr: projectedMrr,
        profit: projectedMrr - costs,
        cumulativeRevenue
      };
    });
  }, [
    costs,
    customerCount,
    effectiveRetentionRate,
    horizon,
    newSignups,
    price
  ]);

  const clampedSelectedMonth = clamp(selectedMonth, 1, horizon);
  const selectedPoint = projection[clampedSelectedMonth - 1];

  const mrr = price * customerCount;
  const netRevenue = mrr - costs;
  const margin = mrr > 0 ? (netRevenue / mrr) * 100 : 0;
  const customerLifetimeValue = price * averageMonths;
  const projectedRevenue =
    projection.length > 0 ? projection[projection.length - 1].cumulativeRevenue : 0;
  const projectedProfit = projection.reduce((total, point) => total + point.profit, 0);
  const customersNeededForTarget = price > 0 ? targetMrrValue / price : 0;
  const monthsToTarget = Math.max(horizon - 1, 1);
  const retainedBaseAtHorizon =
    customerCount * Math.pow(effectiveRetentionRate, monthsToTarget);
  const requiredMonthlySignups =
    customersNeededForTarget <= retainedBaseAtHorizon
      ? 0
      : effectiveRetentionRate === 1
        ? (customersNeededForTarget - customerCount) / monthsToTarget
        : ((customersNeededForTarget -
            customerCount * Math.pow(effectiveRetentionRate, monthsToTarget)) *
            (1 - effectiveRetentionRate)) /
          (1 - Math.pow(effectiveRetentionRate, monthsToTarget));
  const targetRevenueGap = Math.max(0, targetMrrValue - mrr);
  const targetProfitAtGoal = targetMrrValue - costs;

  const metrics: Metric[] =
    mode === "forward"
      ? [
          { label: "Current monthly revenue", value: formatCurrency(mrr) },
          {
            label: "Monthly profit",
            value: formatCurrency(netRevenue),
            tone: netRevenue >= 0 ? "positive" : "warning"
          },
          {
            label: "Estimated customer value",
            value: formatCurrency(customerLifetimeValue),
            tone: "positive"
          },
          {
            label: `${horizon}-month projected revenue`,
            value: formatCurrency(projectedRevenue)
          }
        ]
      : [
          { label: "Target monthly revenue", value: formatCurrency(targetMrrValue) },
          { label: "Current monthly revenue", value: formatCurrency(mrr) },
          {
            label: "Monthly revenue gap",
            value: formatCurrency(targetRevenueGap),
            tone: targetRevenueGap === 0 ? "positive" : "warning"
          },
          {
            label: "New customers needed / month",
            value: formatNumber(Math.max(0, requiredMonthlySignups))
          }
        ];

  const chartWidth = 980;
  const chartHeight = 420;
  const chartLeft = 88;
  const chartRight = 86;
  const chartTop = 28;
  const chartBottom = 56;
  const innerWidth = chartWidth - chartLeft - chartRight;
  const innerHeight = chartHeight - chartTop - chartBottom;
  const maxMrr = Math.max(1, ...projection.map((point) => point.mrr), costs);
  const maxCumulative = Math.max(
    1,
    ...projection.map((point) => point.cumulativeRevenue)
  );
  const tickFractions = [1, 0.75, 0.5, 0.25, 0];

  const getX = (month: number) =>
    chartLeft + ((month - 1) / Math.max(horizon - 1, 1)) * innerWidth;
  const getMrrY = (value: number) =>
    chartTop + innerHeight - (value / maxMrr) * innerHeight;
  const getCumulativeY = (value: number) =>
    chartTop + innerHeight - (value / maxCumulative) * innerHeight;

  const mrrLinePath = buildLinePath(
    projection,
    (point) => getX(point.month),
    (point) => getMrrY(point.mrr)
  );
  const cumulativeLinePath = buildLinePath(
    projection,
    (point) => getX(point.month),
    (point) => getCumulativeY(point.cumulativeRevenue)
  );
  const mrrAreaPath = `${mrrLinePath} L ${getX(horizon)} ${
    chartTop + innerHeight
  } L ${getX(1)} ${chartTop + innerHeight} Z`;

  return (
    <main className="page-shell">
      <section className="hero-section">
        <div className="hero-actions">
          <p className="eyebrow">MRR calculator</p>
          <Link className="text-link" href="/about">
            About this tool
          </Link>
        </div>

        <div className="hero-grid">
          <div className="hero-content">
            <div className="mode-tabs" role="tablist" aria-label="Calculator mode">
              <button
                className={`mode-tab ${mode === "forward" ? "mode-tab-active" : ""}`}
                type="button"
                role="tab"
                aria-selected={mode === "forward"}
                onClick={() => setMode("forward")}
              >
                Forecast
              </button>
              <button
                className={`mode-tab ${mode === "reverse" ? "mode-tab-active" : ""}`}
                type="button"
                role="tab"
                aria-selected={mode === "reverse"}
                onClick={() => setMode("reverse")}
              >
                Goal
              </button>
            </div>
            <h1>
              {mode === "forward"
                ? "Model recurring revenue without the spreadsheet mess."
                : "Start with the goal, then map the growth required to hit it."}
            </h1>
            <p className="lede">
              {mode === "forward"
                ? "Use a small set of inputs to pressure-test pricing, retention, costs, and customer growth."
                : "Set a monthly revenue target and see the customer count, pace, and economics behind it."}
            </p>
            <p className="hero-note">
              Built for subscription products, retainers, memberships, and other recurring revenue models.
            </p>
          </div>

          <aside className="hero-panel" aria-label="Current scenario snapshot">
            <p className="eyebrow">Scenario snapshot</p>
            <div className="hero-panel-grid">
              <div>
                <span>Price</span>
                <strong>{formatCurrency(price)}</strong>
              </div>
              <div>
                <span>Costs</span>
                <strong>{formatCurrency(costs)}</strong>
              </div>
              <div>
                <span>Retention</span>
                <strong>{(effectiveRetentionRate * 100).toFixed(1)}%</strong>
              </div>
              <div>
                <span>Outlook</span>
                <strong>{horizon} months</strong>
              </div>
            </div>
            <div className="hero-ribbon" aria-hidden="true" />
          </aside>
        </div>

        <div className="metrics-grid">
          {metrics.map((metric) => (
            <article
              className={`metric-card ${metric.tone ? `metric-card-${metric.tone}` : ""}`}
              key={metric.label}
            >
              <p>{metric.label}</p>
              <strong>{metric.value}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="calculator-layout">
        <section className="inputs-card">
          <div className="section-heading">
            <div>
              <p>Inputs</p>
              <h2>Your starting numbers</h2>
            </div>
          </div>

          <div className="input-grid">
            <label className="field">
              <span>Monthly price per customer</span>
              <div className="input-wrap">
                <span className="prefix">$</span>
                <input
                  inputMode="decimal"
                  value={subscriptionPrice}
                  onChange={(event) => setSubscriptionPrice(event.target.value)}
                  aria-label="Monthly price per customer"
                />
              </div>
            </label>

            <label className="field">
              <span>Monthly business costs</span>
              <div className="input-wrap">
                <span className="prefix">$</span>
                <input
                  inputMode="decimal"
                  value={monthlyCosts}
                  onChange={(event) => setMonthlyCosts(event.target.value)}
                  aria-label="Monthly business costs"
                />
              </div>
            </label>

            <label className="field">
              <span>Customers</span>
              <div className="input-wrap">
                <input
                  inputMode="numeric"
                  value={customers}
                  onChange={(event) => setCustomers(event.target.value)}
                  aria-label="Number of customers"
                />
              </div>
            </label>

            <label className="field">
              <span>Monthly customer loss</span>
              <div className="input-wrap">
                <input
                  inputMode="decimal"
                  value={churnRate}
                  onChange={(event) => setChurnRate(event.target.value)}
                  aria-label="Monthly customer loss percentage"
                />
                <span className="suffix">%</span>
              </div>
            </label>

            {mode === "forward" ? (
              <label className="field">
                <span>New customers per month</span>
                <div className="input-wrap">
                  <input
                    inputMode="decimal"
                    value={newSignupsPerMonth}
                    onChange={(event) => setNewSignupsPerMonth(event.target.value)}
                    aria-label="New customers per month"
                  />
                </div>
              </label>
            ) : null}

            <label className="field field-wide">
              <span>Average time a customer stays</span>
              <div className="input-wrap">
                <input
                  inputMode="decimal"
                  value={averageSubscriptionTime}
                  onChange={(event) =>
                    setAverageSubscriptionTime(event.target.value)
                  }
                  aria-label="Average customer time in months"
                />
                <span className="suffix">months</span>
              </div>
            </label>

            <div className="field field-wide">
              <span>Forecast length</span>
              <div className="time-assumption-group" role="group" aria-label="Forecast length">
                {[12, 18, 24].map((months) => (
                  <button
                    className={`time-chip ${horizon === months ? "time-chip-active" : ""}`}
                    key={months}
                    type="button"
                    onClick={() => {
                      setProjectionHorizon(months);
                      setSelectedMonth((current) => clamp(current, 1, months));
                    }}
                  >
                    {months} months
                  </button>
                ))}
              </div>
            </div>

            {mode === "reverse" ? (
              <label className="field field-wide">
                <span>Target monthly revenue</span>
                <div className="input-wrap">
                  <span className="prefix">$</span>
                  <input
                    inputMode="decimal"
                    value={targetMrr}
                    onChange={(event) => setTargetMrr(event.target.value)}
                    aria-label="Target monthly revenue"
                  />
                </div>
              </label>
            ) : null}
          </div>
        </section>

        <aside className="summary-card">
          <div className="section-heading">
            <div>
              <p>{mode === "forward" ? "Snapshot" : "Goal plan"}</p>
              <h2>{mode === "forward" ? "Where things stand" : "What it may take"}</h2>
            </div>
          </div>

          <div className="summary-list">
            {mode === "forward" ? (
              <>
                <div>
                  <span>Profit over {horizon} months</span>
                  <strong>{formatCurrency(projectedProfit)}</strong>
                </div>
                <div>
                  <span>Projected customers at month {horizon}</span>
                  <strong>
                    {projection.length > 0
                      ? formatNumber(
                          projection[projection.length - 1].customers
                        )
                      : "0.0"}
                  </strong>
                </div>
                <div>
                  <span>Current margin</span>
                  <strong>{Number.isFinite(margin) ? `${margin.toFixed(1)}%` : "0.0%"}</strong>
                </div>
                <div>
                  <span>Customer loss assumption</span>
                  <strong>{churnPercent.toFixed(1)}% monthly</strong>
                </div>
                <div>
                  <span>New customer assumption</span>
                  <strong>{formatNumber(newSignups)} per month</strong>
                </div>
                <div>
                  <span>Estimated monthly retention</span>
                  <strong>{(effectiveRetentionRate * 100).toFixed(1)}% retained monthly</strong>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span>Target monthly revenue</span>
                  <strong>{formatCurrency(targetMrrValue)}</strong>
                </div>
                <div>
                  <span>Customers needed to reach goal</span>
                  <strong>{formatNumber(customersNeededForTarget)}</strong>
                </div>
                <div>
                  <span>New customers needed each month to reach the goal by month {horizon}</span>
                  <strong>{formatNumber(Math.max(0, requiredMonthlySignups))}</strong>
                </div>
                <div>
                  <span>Monthly revenue gap</span>
                  <strong>{formatCurrency(targetRevenueGap)}</strong>
                </div>
                <div>
                  <span>Projected profit at target revenue</span>
                  <strong>{formatCurrency(targetProfitAtGoal)}</strong>
                </div>
              </>
            )}
          </div>
        </aside>
      </section>

      {mode === "forward" ? (
        <section className="projection-card">
          <div className="projection-topbar">
            <div className="section-heading">
              <div>
                <p>Forecast</p>
                <h2>{horizon}-month outlook</h2>
              </div>
            </div>

            <div className="slider-card">
              <div className="slider-copy">
                <span>Forecast length</span>
                <strong>{horizon} months</strong>
              </div>
              <input
                className="range-slider"
                type="range"
                min="12"
                max="24"
                step="1"
                value={horizon}
                onChange={(event) => {
                  const nextHorizon = clamp(Number(event.target.value), 12, 24);
                  setProjectionHorizon(nextHorizon);
                  setSelectedMonth((current) => clamp(current, 1, nextHorizon));
                }}
                aria-label="Forecast length in months"
              />
              <div className="slider-scale" aria-hidden="true">
                <span>12</span>
                <span>18</span>
                <span>24</span>
              </div>
            </div>
          </div>

          <p className="chart-subtitle">
            This forecast assumes {formatNumber(newSignups)} new customers each month,
            {churnPercent.toFixed(1)}% monthly customer loss, and an average customer
            lifespan of {averageMonths.toFixed(0)} months.
          </p>

          <div className="chart-shell">
            <svg
              className="chart-svg"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label={`${horizon}-month forecast chart`}
            >
              <defs>
                <linearGradient id="mrrAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#bdbbff" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {tickFractions.map((fraction) => {
                const y = chartTop + innerHeight - innerHeight * fraction;
                const leftValue = maxMrr * fraction;
                const rightValue = maxCumulative * fraction;

                return (
                  <g key={fraction}>
                    <line
                      className="chart-grid-line"
                      x1={chartLeft}
                      y1={y}
                      x2={chartWidth - chartRight}
                      y2={y}
                    />
                    <text className="chart-axis-label" x={chartLeft - 16} y={y + 6} textAnchor="end">
                      {formatCurrency(leftValue)}
                    </text>
                    <text
                      className="chart-axis-label chart-axis-label-right"
                      x={chartWidth - chartRight + 16}
                      y={y + 6}
                    >
                      {formatCurrency(rightValue)}
                    </text>
                  </g>
                );
              })}

              {projection.map((point) => (
                <line
                  className="chart-vertical-grid"
                  key={point.month}
                  x1={getX(point.month)}
                  y1={chartTop}
                  x2={getX(point.month)}
                  y2={chartTop + innerHeight}
                />
              ))}

              <path className="chart-area" d={mrrAreaPath} />
              <path className="chart-line chart-line-mrr" d={mrrLinePath} />
              <path
                className="chart-line chart-line-cumulative"
                d={cumulativeLinePath}
              />

              <line
                className="chart-cost-line"
                x1={chartLeft}
                y1={getMrrY(costs)}
                x2={chartWidth - chartRight}
                y2={getMrrY(costs)}
              />

              <line
                className="chart-focus-line"
                x1={getX(selectedPoint.month)}
                y1={chartTop}
                x2={getX(selectedPoint.month)}
                y2={chartTop + innerHeight}
              />

              <rect
                className="chart-hover-surface"
                x={chartLeft}
                y={chartTop}
                width={innerWidth}
                height={innerHeight}
                onMouseMove={(event) => {
                  const svg = event.currentTarget.ownerSVGElement;
                  if (!svg) {
                    return;
                  }

                  const bounds = svg.getBoundingClientRect();
                  const relativeX = clamp(
                    ((event.clientX - bounds.left) / bounds.width) * chartWidth,
                    chartLeft,
                    chartWidth - chartRight
                  );
                  const monthIndex = Math.round(
                    ((relativeX - chartLeft) / innerWidth) * Math.max(horizon - 1, 1)
                  );

                  setSelectedMonth(clamp(monthIndex + 1, 1, horizon));
                }}
              />

              {projection.map((point) => {
                const isSelected = point.month === selectedPoint.month;

                return (
                  <g key={`point-${point.month}`}>
                    <circle
                      className={`chart-point chart-point-mrr ${
                        isSelected ? "is-selected" : ""
                      }`}
                      cx={getX(point.month)}
                      cy={getMrrY(point.mrr)}
                      r={isSelected ? 8 : 5}
                      onClick={() => setSelectedMonth(point.month)}
                    />
                    <circle
                      className={`chart-point chart-point-cumulative ${
                        isSelected ? "is-selected" : ""
                      }`}
                      cx={getX(point.month)}
                      cy={getCumulativeY(point.cumulativeRevenue)}
                      r={isSelected ? 8 : 5}
                      onClick={() => setSelectedMonth(point.month)}
                    />
                  </g>
                );
              })}

              {projection.map((point) => (
                <text
                  className="chart-month-label"
                  key={`label-${point.month}`}
                  x={getX(point.month)}
                  y={chartHeight - 18}
                  textAnchor="middle"
                >
                  M{point.month}
                </text>
              ))}
            </svg>

            <aside
              className="chart-detail-card"
              style={{
                left: `clamp(24px, calc(${(
                  (getX(selectedPoint.month) / chartWidth) *
                  100
                ).toFixed(2)}% - 40px), calc(100% - 444px))`
              }}
            >
              <p className="detail-month">Month {selectedPoint.month}</p>
              <p className="detail-line">Monthly revenue : {formatCurrency(selectedPoint.mrr)}</p>
              <p className="detail-line detail-line-cumulative">
                Total revenue so far : {formatCurrency(selectedPoint.cumulativeRevenue)}
              </p>
              <p className="detail-line detail-line-subscribers">
                Customers : {formatNumber(selectedPoint.customers)}
              </p>
            </aside>
          </div>
        </section>
      ) : null}

      <section className="formula-card">
        <div className="section-heading">
          <div>
            <p>Method</p>
            <h2>How the numbers are calculated</h2>
          </div>
        </div>

        {mode === "forward" ? (
          <div className="formula-grid">
            <article className="formula-block">
              <h3>Current Monthly Revenue</h3>
              <p>
                <strong>{formatCurrency(mrr)}</strong> = {formatNumber(customerCount)}{" "}
                customers × {formatCurrency(price)} monthly price
              </p>
            </article>

            <article className="formula-block">
              <h3>Current Profit</h3>
              <p>
                <strong>{formatCurrency(netRevenue)}</strong> = {formatCurrency(mrr)} monthly revenue
                {" "}− {formatCurrency(costs)} monthly costs
              </p>
            </article>

            <article className="formula-block">
              <h3>Estimated Customer Value</h3>
              <p>
                <strong>{formatCurrency(customerLifetimeValue)}</strong> ={" "}
                {formatCurrency(price)} monthly price × {averageMonths.toFixed(1)}{" "}
                average months
              </p>
            </article>

            <article className="formula-block">
              <h3>Retention Estimate</h3>
              <p>
                Monthly retention after customer loss is{" "}
                <strong>{(retentionRate * 100).toFixed(1)}%</strong>. Retention based on
                average customer lifespan is{" "}
                <strong>{(tenureRetentionRate * 100).toFixed(1)}%</strong>. The model uses a
                combined retention rate of{" "}
                <strong>{(effectiveRetentionRate * 100).toFixed(1)}%</strong>.
              </p>
            </article>

            <article className="formula-block formula-block-wide">
              <h3>Forecast Formula</h3>
              <p>
                After month 1, projected customers are calculated like this:
              </p>
              <code>
                next customers = previous customers × combined retention + new customers
              </code>
              <p>
                With your current numbers, that becomes:
              </p>
              <code>
                next customers = previous customers ×{" "}
                {effectiveRetentionRate.toFixed(4)} + {formatNumber(newSignups)}
              </code>
            </article>

            <article className="formula-block">
              <h3>Projected Monthly Revenue</h3>
              <p>Each month’s revenue is:</p>
              <code>projected monthly revenue = projected customers × monthly price</code>
            </article>

            <article className="formula-block">
              <h3>Total Revenue</h3>
              <p>
                Total revenue is the running sum of each month’s projected revenue
                across the selected {horizon}-month period.
              </p>
            </article>

            <article className="formula-block">
              <h3>Projected Profit</h3>
              <p>Each month’s profit is:</p>
              <code>monthly profit = projected monthly revenue − monthly costs</code>
            </article>

            <article className="formula-block">
              <h3>What The Chart Shows</h3>
              <p>
                The dark line shows projected monthly revenue, the teal line shows total
                revenue over time, and the dashed gold line marks your fixed monthly
                cost level. Hover over the chart to see the numbers for a specific month.
              </p>
            </article>
          </div>
        ) : (
          <div className="formula-grid">
            <article className="formula-block">
              <h3>Customers Needed</h3>
              <p>
                <strong>{formatNumber(customersNeededForTarget)}</strong> ={" "}
                {formatCurrency(targetMrrValue)} target monthly revenue / {formatCurrency(price)}{" "}
                monthly price
              </p>
            </article>

            <article className="formula-block">
              <h3>Current Revenue Gap</h3>
              <p>
                <strong>{formatCurrency(targetRevenueGap)}</strong> ={" "}
                {formatCurrency(targetMrrValue)} target monthly revenue - {formatCurrency(mrr)} current monthly revenue
              </p>
            </article>

            <article className="formula-block">
              <h3>Retention Used</h3>
              <p>
                Retention after customer loss is <strong>{(retentionRate * 100).toFixed(1)}%</strong>.
                Retention based on customer lifespan is <strong>{(tenureRetentionRate * 100).toFixed(1)}%</strong>.
                Combined retention is <strong>{(effectiveRetentionRate * 100).toFixed(1)}%</strong>.
              </p>
            </article>

            <article className="formula-block">
              <h3>Profit At Goal</h3>
              <p>
                <strong>{formatCurrency(targetProfitAtGoal)}</strong> ={" "}
                {formatCurrency(targetMrrValue)} target monthly revenue - {formatCurrency(costs)} monthly costs
              </p>
            </article>

            <article className="formula-block formula-block-wide">
              <h3>Required Monthly New Customers</h3>
              <p>
                The planner estimates the steady pace of new customers needed each
                month to reach {formatCurrency(targetMrrValue)} by month {horizon},
                after accounting for customer retention over time.
              </p>
              <code>
                target customers = current customers × retention^(months - 1) +
                monthly new customers × retention series
              </code>
              <p>
                With your current numbers, the estimated pace is{" "}
                <strong>{formatNumber(Math.max(0, requiredMonthlySignups))}</strong>{" "}
                new customers per month.
              </p>
            </article>
          </div>
        )}
      </section>
    </main>
  );
}
