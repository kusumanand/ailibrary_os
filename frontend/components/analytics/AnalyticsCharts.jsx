'use client';
import React, { useState } from 'react';
import { BarChart3, TrendingUp, AlertCircle, PieChart } from 'lucide-react';

/**
 * Standard LIBRARICORE Color Palette for Charts
 */
export const CHART_COLORS = [
  '#8b5cf6', // Purple (primary)
  '#06b6d4', // Cyan
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#f43f5e', // Rose
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#64748b'  // Slate
];

/**
 * Empty Chart State Component
 */
export function EmptyChartState({ message = 'No analytics data available for the selected period.', height = 200 }) {
  return (
    <div
      className="flex flex-col items-center justify-center text-center p-6 bg-slate-50/50 dark:bg-[#0b1329]/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-800"
      style={{ minHeight: `${height}px` }}
    >
      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2.5">
        <BarChart3 size={20} />
      </div>
      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{message}</p>
      <p className="text-[11px] text-slate-400 mt-1 max-w-sm">
        Circulation events and catalog transactions recorded in this period will appear here in real time.
      </p>
    </div>
  );
}

/**
 * Multi-Series SVG Line & Area Trend Chart
 * @param {Array<{ label: string, [key: string]: number }>} data
 * @param {Array<{ key: string, name: string, color: string }>} series
 */
export function LineTrendChart({
  data = [],
  series = [
    { key: 'issues', name: 'Issues / Loans', color: '#8b5cf6' },
    { key: 'returns', name: 'Returns', color: '#06b6d4' }
  ],
  height = 220
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data || data.length === 0) {
    return <EmptyChartState message="No circulation trends recorded for this timeframe." height={height} />;
  }

  // Calculate maximum value across all series
  let maxValue = 0;
  data.forEach(d => {
    series.forEach(s => {
      const val = Number(d[s.key]) || 0;
      if (val > maxValue) maxValue = val;
    });
  });

  const chartMax = Math.max(5, Math.ceil(maxValue * 1.15));
  const padding = { top: 20, right: 20, bottom: 35, left: 35 };
  const width = 600; // viewBox width

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const getX = (i) => {
    if (data.length <= 1) return padding.left + plotWidth / 2;
    return padding.left + (i / (data.length - 1)) * plotWidth;
  };

  const getY = (val) => {
    return padding.top + plotHeight - (val / chartMax) * plotHeight;
  };

  // Generate SVG path for a series
  const generatePath = (key) => {
    return data.map((d, i) => {
      const x = getX(i);
      const y = getY(Number(d[key]) || 0);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
  };

  // Generate area path for subtle gradient fill
  const generateAreaPath = (key) => {
    if (data.length === 0) return '';
    const line = data.map((d, i) => {
      const x = getX(i);
      const y = getY(Number(d[key]) || 0);
      return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
    }).join(' ');
    const lastX = getX(data.length - 1);
    const firstX = getX(0);
    const bottomY = padding.top + plotHeight;
    return `${line} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  const yTicks = [0, Math.round(chartMax / 2), chartMax];

  return (
    <div className="w-full flex flex-col justify-between">
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
          style={{ minHeight: `${height}px` }}
        >
          <defs>
            {series.map((s) => (
              <linearGradient key={`grad-${s.key}`} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0.0" />
              </linearGradient>
            ))}
          </defs>

          {/* Horizontal Gridlines */}
          {yTicks.map((tickVal, idx) => {
            const y = getY(tickVal);
            return (
              <g key={idx}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="4 4"
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="text-[10px] font-mono fill-slate-400 dark:fill-slate-500 font-bold"
                >
                  {tickVal}
                </text>
              </g>
            );
          })}

          {/* Area Fills */}
          {series.map((s) => (
            <path
              key={`area-${s.key}`}
              d={generateAreaPath(s.key)}
              fill={`url(#grad-${s.key})`}
            />
          ))}

          {/* Lines */}
          {series.map((s) => (
            <path
              key={`line-${s.key}`}
              d={generatePath(s.key)}
              fill="none"
              stroke={s.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Data Points and Hover Lines */}
          {data.map((d, i) => {
            const x = getX(i);
            const isHovered = hoveredIdx === i;

            return (
              <g key={i}>
                {/* X Axis Labels (selective based on data length) */}
                {(data.length <= 14 || i % Math.ceil(data.length / 8) === 0 || i === data.length - 1) && (
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    className="text-[10px] font-bold fill-slate-500 dark:fill-slate-400"
                  >
                    {d.label || d.day || ''}
                  </text>
                )}

                {/* Hover vertical indicator */}
                {isHovered && (
                  <line
                    x1={x}
                    y1={padding.top}
                    x2={x}
                    y2={padding.top + plotHeight}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                )}

                {/* Circles for each series */}
                {series.map((s) => {
                  const y = getY(Number(d[s.key]) || 0);
                  return (
                    <circle
                      key={`${s.key}-${i}`}
                      cx={x}
                      cy={y}
                      r={isHovered ? 5 : 3}
                      fill={s.color}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="transition-all duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(i)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  );
                })}

                {/* Transparent overlay column for easy hover trigger */}
                <rect
                  x={x - (plotWidth / (data.length * 2 || 2))}
                  y={padding.top}
                  width={Math.max(10, plotWidth / (data.length || 1))}
                  height={plotHeight}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            className="absolute top-2 right-2 bg-slate-900/90 dark:bg-slate-950/95 text-white p-2.5 rounded-xl text-xs shadow-lg border border-slate-700/50 backdrop-blur-sm pointer-events-none z-10 space-y-1 min-w-[120px]"
          >
            <p className="font-bold text-[11px] text-slate-300 border-b border-slate-700 pb-1">
              {data[hoveredIdx].label || data[hoveredIdx].day || 'Period'}
            </p>
            {series.map((s) => (
              <div key={s.key} className="flex justify-between items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-mono font-bold">{data[hoveredIdx][s.key] || 0}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clean Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 mt-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md shadow-xs" style={{ backgroundColor: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Interactive Donut / Pie Distribution Chart
 * @param {Array<{ label: string, value: number, color?: string }>} data
 */
export function DonutDistributionChart({
  data = [],
  title = '',
  centerLabel = 'Total',
  size = 180,
  strokeWidth = 24
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const cleanData = data
    .filter(d => (Number(d.value) || 0) > 0)
    .map((d, i) => ({
      ...d,
      value: Number(d.value),
      color: d.color || CHART_COLORS[i % CHART_COLORS.length]
    }));

  const total = cleanData.reduce((acc, d) => acc + d.value, 0);

  if (total === 0 || cleanData.length === 0) {
    return <EmptyChartState message="No distribution data recorded for this category." height={size} />;
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let accumulatedOffset = 0;
  const slices = cleanData.map((d) => {
    const percentage = d.value / total;
    const strokeDasharray = `${percentage * circumference} ${circumference}`;
    const strokeDashoffset = -accumulatedOffset;
    accumulatedOffset += percentage * circumference;

    return {
      ...d,
      percentage: Math.round(percentage * 100),
      strokeDasharray,
      strokeDashoffset
    };
  });

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6 p-2">
      {/* Donut SVG */}
      <div className="relative shrink-0 flex items-center justify-center" style={{ width: `${size}px`, height: `${size}px` }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background track */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
          />
          {/* Slices */}
          {slices.map((s, idx) => (
            <circle
              key={idx}
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke={s.color}
              strokeWidth={hoveredIdx === idx ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={s.strokeDasharray}
              strokeDashoffset={s.strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}
        </svg>

        {/* Center Metric Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
          <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono">
            {activeSlice ? activeSlice.value.toLocaleString() : total.toLocaleString()}
          </span>
          {activeSlice && (
            <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400">
              {activeSlice.percentage}%
            </span>
          )}
        </div>
      </div>

      {/* Legend & Breakdown */}
      <div className="flex-1 w-full space-y-2">
        {slices.map((s, idx) => (
          <div
            key={idx}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`flex items-center justify-between p-2 rounded-xl text-xs transition cursor-pointer ${
              hoveredIdx === idx
                ? 'bg-slate-100 dark:bg-slate-800/80 scale-[1.02]'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            }`}
          >
            <div className="flex items-center gap-2.5 truncate">
              <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: s.color }} />
              <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">{s.label}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono font-bold text-slate-900 dark:text-white">{s.value.toLocaleString()}</span>
              <span className="font-mono text-[11px] text-slate-400 w-9 text-right font-medium">{s.percentage}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Bar Metric Chart (Horizontal Ranking or Proportional Bars)
 * @param {Array<{ label: string, value: number, sublabel?: string, color?: string }>} data
 */
export function BarMetricChart({
  data = [],
  valueSuffix = '',
  maxBarHeight = 12,
  barColor = '#8b5cf6'
}) {
  const cleanData = data.filter(d => Number(d.value) !== undefined && d.label);

  if (cleanData.length === 0) {
    return <EmptyChartState message="No ranking data recorded for this view." height={160} />;
  }

  const maxValue = Math.max(1, ...cleanData.map(d => Number(d.value) || 0));

  return (
    <div className="space-y-3.5">
      {cleanData.map((d, idx) => {
        const val = Number(d.value) || 0;
        const pct = Math.min(100, Math.max(4, Math.round((val / maxValue) * 100)));
        const color = d.color || barColor;

        return (
          <div key={idx} className="space-y-1.5 group">
            <div className="flex justify-between items-center text-xs">
              <div className="flex items-center gap-2 truncate pr-2">
                <span className="font-bold text-slate-900 dark:text-white truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition">
                  {d.label}
                </span>
                {d.sublabel && (
                  <span className="text-[11px] text-slate-400 truncate">({d.sublabel})</span>
                )}
              </div>
              <span className="font-mono font-bold text-slate-900 dark:text-white shrink-0">
                {val.toLocaleString()} {valueSuffix}
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 group-hover:opacity-90 shadow-xs"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
