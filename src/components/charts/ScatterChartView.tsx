import React, { useMemo, useState } from 'react';
import { DataRow } from '../../types/data';
import { CHART_PALETTE, formatCompact, formatNumber } from '../../utils/dataEngine';
import {
  ChartEmptyNotice,
  ChartTooltip,
  TooltipState,
  niceTicks,
  useContainerSize,
} from './ChartFrame';

interface ScatterChartViewProps {
  rows: DataRow[];
  xKey: string;
  yKey: string;
  sizeKey?: string;
  groupKey?: string;
  labelKey?: string;
  showTrendline?: boolean;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const ScatterChartView: React.FC<ScatterChartViewProps> = ({
  rows,
  xKey,
  yKey,
  sizeKey,
  groupKey,
  labelKey,
  showTrendline = true,
  onSelectCategory,
  heightClass = 'h-72',
}) => {
  const { ref, width, height } = useContainerSize();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { points, groupNames, regression } = useMemo(() => {
    const pts: {
      x: number;
      y: number;
      size: number;
      group: string;
      label: string;
    }[] = [];
    const groups = new Set<string>();

    for (const row of rows) {
      const xv = row[xKey];
      const yv = row[yKey];
      if (typeof xv !== 'number' || typeof yv !== 'number') continue;
      const sv = sizeKey && typeof row[sizeKey] === 'number' ? (row[sizeKey] as number) : 1;
      const gv = groupKey && row[groupKey] ? String(row[groupKey]) : 'All';
      groups.add(gv);
      const lv = labelKey && row[labelKey] ? String(row[labelKey]) : gv;
      pts.push({ x: xv, y: yv, size: sv, group: gv, label: lv });
    }

    // Linear regression
    let reg: { slope: number; intercept: number } | null = null;
    if (pts.length >= 2) {
      const n = pts.length;
      const sumX = pts.reduce((a, p) => a + p.x, 0);
      const sumY = pts.reduce((a, p) => a + p.y, 0);
      const meanX = sumX / n;
      const meanY = sumY / n;
      let num = 0;
      let den = 0;
      for (const p of pts) {
        num += (p.x - meanX) * (p.y - meanY);
        den += (p.x - meanX) ** 2;
      }
      if (den > 1e-9) {
        const slope = num / den;
        reg = { slope, intercept: meanY - slope * meanX };
      }
    }

    return { points: pts, groupNames: Array.from(groups), regression: reg };
  }, [rows, xKey, yKey, sizeKey, groupKey, labelKey]);

  if (points.length === 0) {
    return (
      <ChartEmptyNotice message="Select two numeric fields to plot correlation." />
    );
  }

  const xVals = points.map((p) => p.x);
  const yVals = points.map((p) => p.y);
  const sVals = points.map((p) => p.size);
  const xTicks = niceTicks(Math.min(...xVals), Math.max(...xVals), 5);
  const yTicks = niceTicks(Math.min(...yVals), Math.max(...yVals), 5);

  const xMin = xTicks[0];
  const xMax = xTicks[xTicks.length - 1] || xMin + 1;
  const yMin = yTicks[0];
  const yMax = yTicks[yTicks.length - 1] || yMin + 1;
  const sMin = Math.min(...sVals);
  const sMax = Math.max(...sVals);

  const margin = { top: 14, right: 20, bottom: 38, left: 56 };
  const plotW = Math.max(80, width - margin.left - margin.right);
  const plotH = Math.max(80, height - margin.top - margin.bottom);

  const mapX = (v: number) =>
    ((v - xMin) / Math.max(1e-9, xMax - xMin)) * plotW;
  const mapY = (v: number) =>
    plotH - ((v - yMin) / Math.max(1e-9, yMax - yMin)) * plotH;
  const mapR = (v: number) => {
    if (!sizeKey || sMax === sMin) return 5.5;
    return 4 + ((v - sMin) / (sMax - sMin)) * 11;
  };

  return (
    <div className="flex flex-col">
      {groupKey && groupNames.length > 1 && (
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          {groupNames.slice(0, 8).map((g, idx) => (
            <button
              key={g}
              type="button"
              onClick={() => onSelectCategory?.(groupKey, g)}
              className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
              />
              <span className="truncate max-w-[120px]">{g}</span>
            </button>
          ))}
        </div>
      )}

      <div ref={ref} className={`relative w-full select-none ${heightClass}`}>
        <svg width={width} height={height} className="overflow-visible">
          <g transform={`translate(${margin.left},${margin.top})`}>
            {yTicks.map((t) => {
              const y = mapY(t);
              return (
                <g key={`y-${t}`}>
                  <line
                    x1={0}
                    y1={y}
                    x2={plotW}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="2 3"
                  />
                  <text
                    x={-8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
                  >
                    {formatCompact(t)}
                  </text>
                </g>
              );
            })}

            {xTicks.map((t) => {
              const x = mapX(t);
              return (
                <g key={`x-${t}`}>
                  <line
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={plotH}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="2 3"
                  />
                  <text
                    x={x}
                    y={plotH + 18}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
                  >
                    {formatCompact(t)}
                  </text>
                </g>
              );
            })}

            {/* Trendline */}
            {showTrendline && regression && (
              <line
                x1={mapX(xMin)}
                y1={Math.max(0, Math.min(plotH, mapY(regression.slope * xMin + regression.intercept)))}
                x2={mapX(xMax)}
                y2={Math.max(0, Math.min(plotH, mapY(regression.slope * xMax + regression.intercept)))}
                className="stroke-slate-400 dark:stroke-slate-500"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
            )}

            {/* Points */}
            {points.map((pt, idx) => {
              const gIdx = Math.max(0, groupNames.indexOf(pt.group));
              const color = CHART_PALETTE[gIdx % CHART_PALETTE.length];
              const cx = mapX(pt.x);
              const cy = mapY(pt.y);
              const r = mapR(pt.size);
              const isHovered = hoveredIdx === idx;

              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={isHovered ? r + 2.5 : r}
                  fill={color}
                  fillOpacity={hoveredIdx !== null && !isHovered ? 0.3 : 0.78}
                  stroke={color}
                  strokeWidth={isHovered ? 2 : 1}
                  className="cursor-pointer transition-opacity duration-150"
                  onMouseEnter={(e) => {
                    setHoveredIdx(idx);
                    const rect = ref.current?.getBoundingClientRect();
                    if (!rect) return;
                    const items = [
                      { label: xKey, value: formatNumber(pt.x), color },
                      { label: yKey, value: formatNumber(pt.y), color },
                    ];
                    if (sizeKey) {
                      items.push({ label: sizeKey, value: formatNumber(pt.size), color });
                    }
                    setTooltip({
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                      title: pt.label,
                      subtitle: groupKey ? `${groupKey}: ${pt.group}` : undefined,
                      items,
                    });
                  }}
                  onMouseLeave={() => {
                    setHoveredIdx(null);
                    setTooltip(null);
                  }}
                  onClick={() => {
                    if (groupKey && pt.group !== 'All') {
                      onSelectCategory?.(groupKey, pt.group);
                    }
                  }}
                />
              );
            })}
          </g>
        </svg>

        <ChartTooltip tooltip={tooltip} containerWidth={width} />
      </div>
    </div>
  );
};
