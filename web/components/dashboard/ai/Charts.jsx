"use client";

const SERIES_COLORS = [
  "#818cf8",
  "#c084fc",
  "#22d3ee",
  "#f472b6",
  "#34d399",
  "#fbbf24",
];

const toFiniteNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value) => {
  const number = toFiniteNumber(value);
  return number.toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });
};

const formatValue = (value, chart) =>
  `${chart?.valuePrefix || ""}${formatNumber(value)}${
    chart?.valueSuffix || ""
  }`;

const truncateLabel = (label, max = 12) => {
  const text = String(label ?? "");
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

const zeroState = (
  <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-xs text-slate-400">
    No chart data available for this selection.
  </div>
);

function BarChart({ chart, labels, series, width }) {
  const height = 300;
  const padding = { top: 28, right: 20, bottom: 74, left: 58 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const allValues = series.flatMap((entry) => entry.values);
  const maxValue = Math.max(...allValues, 0);

  if (maxValue <= 0) return zeroState;

  const groupWidth = plotWidth / labels.length;
  const groupPadding = Math.min(groupWidth * 0.18, 14);
  const innerWidth = Math.max(groupWidth - groupPadding * 2, 4);
  const barWidth = Math.max(innerWidth / series.length - 2, 2);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(labels.length / 16));
  const showValueLabels = labels.length <= 12 && series.length === 1;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      style={{ minWidth: labels.length > 12 ? `${Math.min(width, 900)}px` : undefined }}
      role="img"
      aria-label={`${chart.title || "Bar chart"}: ${labels
        .map(
          (label, index) =>
            `${label} ${formatValue(
              series.reduce((sum, entry) => sum + entry.values[index], 0),
              chart
            )}`
        )
        .join(", ")}`}
    >
      <title>{chart.title || "Bar chart"}</title>
      {ticks.map((tick) => {
        const value = maxValue * tick;
        const y = padding.top + plotHeight - tick * plotHeight;
        return (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="rgba(148,163,184,0.14)"
              strokeDasharray="3 5"
            />
            <text
              x={padding.left - 10}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fill="#94a3b8"
            >
              {formatNumber(value)}
            </text>
          </g>
        );
      })}

      {labels.map((label, labelIndex) => {
        const groupX = padding.left + labelIndex * groupWidth + groupPadding;
        const showXLabel = labelIndex % labelStep === 0;

        return (
          <g key={`${label}-${labelIndex}`}>
            {series.map((entry, seriesIndex) => {
              const value = Math.max(toFiniteNumber(entry.values[labelIndex]), 0);
              const barHeight = (value / maxValue) * plotHeight;
              const x = groupX + seriesIndex * (barWidth + 2);
              const y = padding.top + plotHeight - barHeight;

              return (
                <g key={`${entry.name}-${seriesIndex}`}>
                  {value > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={Math.max(barHeight, 1)}
                      rx={Math.min(3, barWidth / 2)}
                      fill={SERIES_COLORS[seriesIndex % SERIES_COLORS.length]}
                      opacity="0.9"
                    >
                      <title>{`${label} — ${entry.name}: ${formatValue(
                        value,
                        chart
                      )}`}</title>
                    </rect>
                  )}
                  {showValueLabels && value > 0 && (
                    <text
                      x={x + barWidth / 2}
                      y={Math.max(y - 6, 12)}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="#cbd5e1"
                    >
                      {formatValue(value, chart)}
                    </text>
                  )}
                </g>
              );
            })}

            {showXLabel && (
              <text
                x={padding.left + labelIndex * groupWidth + groupWidth / 2}
                y={padding.top + plotHeight + 16}
                textAnchor="end"
                fontSize="10"
                fill="#94a3b8"
                transform={`rotate(-32 ${
                  padding.left + labelIndex * groupWidth + groupWidth / 2
                } ${padding.top + plotHeight + 16})`}
              >
                <title>{String(label)}</title>
                {truncateLabel(label)}
              </text>
            )}
          </g>
        );
      })}

      <line
        x1={padding.left}
        x2={width - padding.right}
        y1={padding.top + plotHeight}
        y2={padding.top + plotHeight}
        stroke="rgba(148,163,184,0.35)"
      />
      <line
        x1={padding.left}
        x2={padding.left}
        y1={padding.top}
        y2={padding.top + plotHeight}
        stroke="rgba(148,163,184,0.35)"
      />
    </svg>
  );
}

function LineChart({ chart, labels, series, width }) {
  const height = 300;
  const padding = { top: 28, right: 24, bottom: 66, left: 58 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const allValues = series.flatMap((entry) => entry.values);
  const maxValue = Math.max(...allValues, 0);

  if (maxValue <= 0) return zeroState;

  const xFor = (index) =>
    labels.length <= 1
      ? padding.left + plotWidth / 2
      : padding.left + (index / (labels.length - 1)) * plotWidth;
  const yFor = (value) =>
    padding.top + plotHeight - (Math.max(toFiniteNumber(value), 0) / maxValue) * plotHeight;

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelStep = Math.max(1, Math.ceil(labels.length / 12));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      style={{ minWidth: labels.length > 14 ? `${Math.min(width, 900)}px` : undefined }}
      role="img"
      aria-label={`${chart.title || "Line chart"}: ${labels
        .map(
          (label, index) =>
            `${label} ${series
              .map(
                (entry) =>
                  `${entry.name} ${formatValue(entry.values[index], chart)}`
              )
              .join(", ")}`
        )
        .join("; ")}`}
    >
      <title>{chart.title || "Line chart"}</title>
      {ticks.map((tick) => {
        const value = maxValue * tick;
        const y = padding.top + plotHeight - tick * plotHeight;
        return (
          <g key={tick}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="rgba(148,163,184,0.14)"
              strokeDasharray="3 5"
            />
            <text
              x={padding.left - 10}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fill="#94a3b8"
            >
              {formatNumber(value)}
            </text>
          </g>
        );
      })}

      {labels.map((label, index) => {
        if (index % labelStep !== 0) return null;
        const x = xFor(index);
        return (
          <text
            key={`${label}-${index}`}
            x={x}
            y={padding.top + plotHeight + 16}
            textAnchor="end"
            fontSize="10"
            fill="#94a3b8"
            transform={`rotate(-32 ${x} ${padding.top + plotHeight + 16})`}
          >
            <title>{String(label)}</title>
            {truncateLabel(label, 11)}
          </text>
        );
      })}

      {series.map((entry, seriesIndex) => {
        const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length];
        const points = labels.map((_, index) => ({
          x: xFor(index),
          y: yFor(entry.values[index]),
          value: toFiniteNumber(entry.values[index]),
        }));

        return (
          <g key={`${entry.name}-${seriesIndex}`}>
            {points.length > 1 && (
              <polyline
                points={points.map((point) => `${point.x},${point.y}`).join(" ")}
                fill="none"
                stroke={color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {points.map((point, index) => (
              <circle
                key={`${entry.name}-${index}`}
                cx={point.x}
                cy={point.y}
                r={labels.length > 30 ? 2.5 : 3.5}
                fill="#0B0D1B"
                stroke={color}
                strokeWidth="2"
              >
                <title>{`${labels[index]} — ${entry.name}: ${formatValue(
                  point.value,
                  chart
                )}`}</title>
              </circle>
            ))}
          </g>
        );
      })}

      <line
        x1={padding.left}
        x2={width - padding.right}
        y1={padding.top + plotHeight}
        y2={padding.top + plotHeight}
        stroke="rgba(148,163,184,0.35)"
      />
      <line
        x1={padding.left}
        x2={padding.left}
        y1={padding.top}
        y2={padding.top + plotHeight}
        stroke="rgba(148,163,184,0.35)"
      />
    </svg>
  );
}

function DonutChart({ chart, labels, series }) {
  const entries = series[0];
  const items = labels
    .map((label, index) => ({
      label: String(label ?? ""),
      value: Math.max(toFiniteNumber(entries.values[index]), 0),
    }))
    .filter((item) => item.value > 0);

  const total = items.reduce((sum, item) => sum + item.value, 0);

  if (total <= 0) return zeroState;

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const segments = items.map((item, index) => {
    const fraction = item.value / total;
    const previousFraction = items
      .slice(0, index)
      .reduce((sum, previous) => sum + previous.value / total, 0);

    return {
      ...item,
      fraction,
      dashLength: fraction * circumference,
      dashOffset: -previousFraction * circumference,
    };
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-center sm:gap-8">
      <svg
        viewBox="0 0 160 160"
        className="h-40 w-40 shrink-0"
        role="img"
        aria-label={`${chart.title || "Donut chart"}: ${items
          .map(
            (item) =>
              `${item.label} ${formatValue(item.value, chart)} (${Math.round(
                (item.value / total) * 100
              )}%)`
          )
          .join(", ")}`}
      >
        <title>{chart.title || "Donut chart"}</title>
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.14)"
          strokeWidth="24"
        />
        {segments.map((segment, index) => {
          const color = SERIES_COLORS[index % SERIES_COLORS.length];

          return (
            <circle
              key={`${segment.label}-${index}`}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="24"
              strokeDasharray={`${segment.dashLength} ${Math.max(
                circumference - segment.dashLength,
                0.01
              )}`}
              strokeDashoffset={segment.dashOffset}
              transform="rotate(-90 80 80)"
            >
              <title>{`${segment.label}: ${formatValue(
                segment.value,
                chart
              )} (${(segment.fraction * 100).toFixed(1)}%)`}</title>
            </circle>
          );
        })}
        <text
          x="80"
          y="78"
          textAnchor="middle"
          fontSize="18"
          fontWeight="700"
          fill="#e2e8f0"
        >
          {formatNumber(total)}
        </text>
        <text
          x="80"
          y="96"
          textAnchor="middle"
          fontSize="9"
          fill="#94a3b8"
        >
          Total
        </text>
      </svg>

      <ul className="w-full max-w-xs space-y-2">
        {items.map((item, index) => (
          <li
            key={`${item.label}-${index}`}
            className="flex items-center justify-between gap-3 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor:
                    SERIES_COLORS[index % SERIES_COLORS.length],
                }}
              />
              <span className="truncate text-slate-300">{item.label}</span>
            </span>
            <span className="shrink-0 font-semibold text-slate-200">
              {formatValue(item.value, chart)}
              <span className="ml-1 text-[10px] font-normal text-slate-500">
                ({((item.value / total) * 100).toFixed(1)}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ChartBlock({ chart }) {
  if (!chart || typeof chart !== "object") return null;

  const labels = Array.isArray(chart.labels)
    ? chart.labels.map((label) => String(label ?? ""))
    : [];

  const series = (Array.isArray(chart.series) ? chart.series : [])
    .filter((entry) => entry && typeof entry === "object")
    .map((entry) => ({
      name: String(entry.name || "Value"),
      values: labels.map((_, index) =>
        toFiniteNumber(Array.isArray(entry.values) ? entry.values[index] : 0)
      ),
    }));

  const chartType = ["bar", "line", "donut"].includes(chart.chartType)
    ? chart.chartType
    : null;

  const hasData =
    chartType &&
    labels.length > 0 &&
    series.length > 0 &&
    series.some((entry) => entry.values.some((value) => value > 0));

  const chartWidth =
    chartType === "line"
      ? Math.max(620, labels.length * 42)
      : Math.max(560, labels.length * (chartType === "donut" ? 0 : 54));

  return (
    <figure className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
      {(chart.title || chart.description) && (
        <figcaption className="mb-4">
          {chart.title && (
            <h4 className="text-sm font-bold text-white">{chart.title}</h4>
          )}
          {chart.description && (
            <p className="mt-1 text-[11px] text-slate-400">
              {chart.description}
            </p>
          )}
        </figcaption>
      )}

      {!hasData ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center">
          <p className="text-xs text-slate-400">
            No chart data available for this selection.
          </p>
        </div>
      ) : chartType === "donut" ? (
        <DonutChart chart={chart} labels={labels} series={series} />
      ) : (
        <>
          <div className="w-full overflow-x-auto pb-1">
            {chartType === "line" ? (
              <LineChart
                chart={chart}
                labels={labels}
                series={series}
                width={chartWidth}
              />
            ) : (
              <BarChart
                chart={chart}
                labels={labels}
                series={series}
                width={chartWidth}
              />
            )}
          </div>

          {series.length > 1 && (
            <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {series.map((entry, index) => (
                <li
                  key={`${entry.name}-${index}`}
                  className="flex items-center gap-1.5 text-[10px] text-slate-400"
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        SERIES_COLORS[index % SERIES_COLORS.length],
                    }}
                  />
                  {entry.name}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </figure>
  );
}
