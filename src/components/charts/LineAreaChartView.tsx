import React, { useMemo, useState } from 'react';
import { AggregationType, DataRow } from '../../types/data';
import {
  CHART_PALETTE,
  formatCompact,
  formatNumber,
  groupAndAggregate,
} from '../../utils/dataEngine';
import {
  ChartEmptyNotice,
  ChartTooltip,
  TooltipState,
  niceTicks,
  useContainerSize,
} from './ChartFrame';

interface LineAreaChartViewProps {
  rows: DataRow[];
  xKey: string;
  yKey: string;
  groupKey?: string;
  aggregation: AggregationType;
  filled?: boolean;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const LineAreaChartView: React.FC<LineAreaChartViewProps> = ({
  rows,
  xKey,
  yKey,
  groupKey,
  aggregation,
  filled = false,
  onSelectCategory,
  heightClass = 'h-72',
}) => {
  const { ref, width, height } = useContainerSize();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const { points, seriesKeys } = useMemo(() => {
    if (!xKey || !yKey || rows.length === 0) return { points: [], seriesKeys: [] };
    return groupAndAggregate(rows, xKey, yKey, aggregation, groupKey || undefined);
  }, [rows, xKey, yKey, groupKey, aggregation]);

  if (!xKey || !yKey || points.length === 0) {
    return <ChartEmptyNotice message="Select an X dimension and metric to render series." />;
  }

  const hasGroups = Boolean(groupKey && seriesKeys.length > 1);
  const activeSeries = hasGroups ? seriesKeys.slice(0, 6) : [yKey];

  let maxVal = 0;
  let minVal = 0;
  for (const pt of points) {
    if (hasGroups && pt.groups) {
      for (const s of activeSeries) {
        const v = pt.groups[s] || 0;
        maxVal = Math.max(maxVal, v);
        minVal = Math.min(minVal, v);
      }
    } else {
      maxVal = Math.max(maxVal, pt.value);
      minVal = Math.min(minVal, pt.value);
    }
  }

  const ticks = niceTicks(Math.min(0, minVal), maxVal || 1, 5);
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1] || 1;
  const ySpan = Math.max(1e-6, yMax - yMin);

  const margin = { top: 16, right: 20, bottom: 38, left: 56 };
  const plotW = Math.max(80, width - margin.left - margin.right);
  const plotH = Math.max(80, height - margin.top - margin.bottom);

  const getX = (idx: number) =>
    points.length === 1 ? plotW / 2 : (idx / (points.length - 1)) * plotW;
  const getY = (val: number) => plotH - ((val - yMin) / ySpan) * plotH;

  const seriesPaths = activeSeries.map((sKey, sIdx) => {
    const coords = points.map((pt, idx) => {
      const val = hasGroups && pt.groups ? pt.groups[sKey] || 0 : pt.value;
      return { x: getX(idx), y: getY(val), val };
    });

    const lineD = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaD =
      coords.length > 0
        ? `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${plotH.toFixed(1)} L ${coords[0].x.toFixed(1)} ${plotH.toFixed(1)} Z`
        : '';

    return {
      key: sKey,
      color: CHART_PALETTE[sIdx % CHART_PALETTE.length],
      coords,
      lineD,
      areaD,
    };
  });

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || points.length === 0) return;
    const relX = e.clientX - rect.left - margin.left;
    const clampedX = Math.max(0, Math.min(plotW, relX));
    const idx =
      points.length === 1
        ? 0
        : Math.round((clampedX / plotW) * (points.length - 1));
    const pt = points[idx];
    setHoverIdx(idx);
    setTooltip({
      x: margin.left + getX(idx),
      y: e.clientY - rect.top,
      title: pt.label,
      subtitle: `${pt.count} record${pt.count === 1 ? '' : 's'} · ${aggregation}`,
      items: activeSeries.map((sKey, sIdx) => ({
        label: sKey,
        value: formatNumber(
          hasGroups && pt.groups ? pt.groups[sKey] || 0 : pt.value
        ),
        color: CHART_PALETTE[sIdx % CHART_PALETTE.length],
      })),
    });
  };

  return (
    <div className="flex flex-col">
      {hasGroups && (
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          {seriesPaths.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => onSelectCategory?.(groupKey!, s.key)}
              className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <span
                className="h-2.5 w-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="truncate max-w-[120px]">{s.key}</span>
            </button>
          ))}
        </div>
      )}

      <div ref={ref} className={`relative w-full select-none ${heightClass}`}>
        <svg
          width={width}
          height={height}
          className="overflow-visible cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => {
            setHoverIdx(null);
            setTooltip(null);
          }}
          onClick={() => {
            if (hoverIdx !== null && points[hoverIdx]) {
              onSelectCategory?.(xKey, points[hoverIdx].label);
            }
          }}
        >
          <defs>
            {seriesPaths.map((s, idx) => (
              <linearGradient
                key={s.key}
                id={`area-grad-${idx}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>

          <g transform={`translate(${margin.left},${margin.top})`}>
            {ticks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={0}
                    y1={y}
                    x2={plotW}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray={tick === 0 ? undefined : '2 3'}
                  />
                  <text
                    x={-8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
                  >
                    {formatCompact(tick)}
                  </text>
                </g>
              );
            })}

            {/* X Axis labels */}
            {points.map((pt, idx) => {
              const show =
                points.length <= 10 || idx % Math.ceil(points.length / 8) === 0;
              if (!show) return null;
              const label =
                pt.label.length > 12 ? `${pt.label.slice(0, 11)}…` : pt.label;
              return (
                <text
                  key={pt.label}
                  x={getX(idx)}
                  y={plotH + 20}
                  textAnchor="middle"
                  className="fill-slate-600 dark:fill-slate-400 text-[11px]"
                >
                  {label}
                </text>
              );
            })}

            {/* Area fills */}
            {filled &&
              seriesPaths.map((s, idx) => (
                <path
                  key={`area-${s.key}`}
                  d={s.areaD}
                  fill={`url(#area-grad-${idx})`}
                />
              ))}

            {/* Lines */}
            {seriesPaths.map((s) => (
              <path
                key={`line-${s.key}`}
                d={s.lineD}
                fill="none"
                stroke={s.color}
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* Hover crosshair */}
            {hoverIdx !== null && (
              <line
                x1={getX(hoverIdx)}
                y1={0}
                x2={getX(hoverIdx)}
                y2={plotH}
                className="stroke-slate-400 dark:stroke-slate-600"
                strokeDasharray="3 3"
              />
            )}

            {/* Point markers */}
            {seriesPaths.map((s) =>
              s.coords.map((c, idx) => {
                const isHovered = hoverIdx === idx;
                if (!isHovered && points.length > 24) return null;
                return (
                  <circle
                    key={`${s.key}-${idx}`}
                    cx={c.x}
                    cy={c.y}
                    r={isHovered ? 5 : 3}
                    fill={s.color}
                    className="stroke-white dark:stroke-slate-900"
                    strokeWidth={isHovered ? 2 : 1.25}
                  />
                );
              })
            )}
          </g>
        </svg>

        <ChartTooltip tooltip={tooltip} containerWidth={width} />
      </div>
    </div>
  );
};
