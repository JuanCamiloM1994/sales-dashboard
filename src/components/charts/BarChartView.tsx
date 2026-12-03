import React, { useMemo, useState } from 'react';
import { ActiveFilter, AggregationType, DataRow } from '../../types/data';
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

interface BarChartViewProps {
  rows: DataRow[];
  xKey: string;
  yKey: string;
  groupKey?: string;
  aggregation: AggregationType;
  orientation?: 'vertical' | 'horizontal';
  mode?: 'grouped' | 'stacked';
  activeFilter?: ActiveFilter | null;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const BarChartView: React.FC<BarChartViewProps> = ({
  rows,
  xKey,
  yKey,
  groupKey,
  aggregation,
  orientation = 'vertical',
  mode = 'grouped',
  activeFilter,
  onSelectCategory,
  heightClass = 'h-72',
}) => {
  const { ref, width, height } = useContainerSize();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { points, seriesKeys } = useMemo(() => {
    if (!xKey || !yKey || rows.length === 0) return { points: [], seriesKeys: [] };
    const result = groupAndAggregate(rows, xKey, yKey, aggregation, groupKey || undefined);
    // Keep top 18 categories for crisp readability if unsorted large cardinality
    const sorted = [...result.points];
    if (sorted.length > 18) {
      sorted.sort((a, b) => b.value - a.value);
      return { points: sorted.slice(0, 18), seriesKeys: result.seriesKeys };
    }
    return { points: sorted, seriesKeys: result.seriesKeys };
  }, [rows, xKey, yKey, groupKey, aggregation]);

  if (!xKey || !yKey || points.length === 0) {
    return <ChartEmptyNotice message="Select a category and metric to render bars." />;
  }

  const isHorizontal = orientation === 'horizontal';
  const hasGroups = Boolean(groupKey && seriesKeys.length > 1);

  const maxVal = useMemo(() => {
    let m = 0;
    for (const p of points) {
      if (hasGroups && p.groups) {
        if (mode === 'stacked') {
          const sum = seriesKeys.reduce((acc, s) => acc + Math.max(0, p.groups![s] || 0), 0);
          m = Math.max(m, sum);
        } else {
          for (const s of seriesKeys) {
            m = Math.max(m, p.groups[s] || 0);
          }
        }
      } else {
        m = Math.max(m, p.value);
      }
    }
    return m || 1;
  }, [points, hasGroups, mode, seriesKeys]);

  const ticks = niceTicks(0, maxVal, 5);
  const scaleMax = ticks[ticks.length - 1] || maxVal;

  const margin = isHorizontal
    ? { top: 12, right: 24, bottom: 28, left: 112 }
    : { top: 14, right: 16, bottom: 44, left: 56 };

  const plotW = Math.max(80, width - margin.left - margin.right);
  const plotH = Math.max(80, height - margin.top - margin.bottom);

  const bandStep = (isHorizontal ? plotH : plotW) / points.length;
  const bandPad = Math.min(12, bandStep * 0.24);
  const bandSize = Math.max(6, bandStep - bandPad);

  return (
    <div className="flex flex-col">
      {hasGroups && (
        <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          {seriesKeys.slice(0, 8).map((sKey, idx) => (
            <button
              key={sKey}
              type="button"
              onClick={() => onSelectCategory?.(groupKey!, sKey)}
              className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <span
                className="h-2.5 w-2.5 rounded-xs shrink-0"
                style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
              />
              <span className="truncate max-w-[120px]">{sKey}</span>
            </button>
          ))}
        </div>
      )}

      <div ref={ref} className={`relative w-full select-none ${heightClass}`}>
        <svg width={width} height={height} className="overflow-visible">
          <g transform={`translate(${margin.left},${margin.top})`}>
            {/* Gridlines & numeric axis */}
            {ticks.map((tick) => {
              const ratio = tick / scaleMax;
              if (isHorizontal) {
                const x = ratio * plotW;
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={plotH}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeDasharray={tick === 0 ? undefined : '2 3'}
                    />
                    <text
                      x={x}
                      y={plotH + 18}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
                    >
                      {formatCompact(tick)}
                    </text>
                  </g>
                );
              }
              const y = plotH - ratio * plotH;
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

            {/* Bars */}
            {points.map((pt, idx) => {
              const offset = idx * bandStep + bandPad / 2;
              const isSelected =
                activeFilter?.column === xKey && activeFilter.value === pt.label;
              const dimmed =
                (activeFilter?.column === xKey && activeFilter.value !== pt.label) ||
                (hoveredIdx !== null && hoveredIdx !== idx);

              const handleEnter = (e: React.MouseEvent<SVGGElement>) => {
                setHoveredIdx(idx);
                const rect = ref.current?.getBoundingClientRect();
                if (!rect) return;
                const items =
                  hasGroups && pt.groups
                    ? seriesKeys.slice(0, 8).map((sKey, sIdx) => ({
                        label: sKey,
                        value: formatNumber(pt.groups![sKey] || 0),
                        color: CHART_PALETTE[sIdx % CHART_PALETTE.length],
                      }))
                    : [
                        {
                          label: yKey,
                          value: formatNumber(pt.value),
                          color: CHART_PALETTE[0],
                        },
                      ];
                setTooltip({
                  x: e.clientX - rect.left,
                  y: e.clientY - rect.top,
                  title: pt.label,
                  subtitle: `${pt.count} record${pt.count === 1 ? '' : 's'} · ${aggregation}`,
                  items,
                });
              };

              const handleMove = (e: React.MouseEvent<SVGGElement>) => {
                const rect = ref.current?.getBoundingClientRect();
                if (!rect) return;
                setTooltip((prev) =>
                  prev
                    ? {
                        ...prev,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      }
                    : null
                );
              };

              const labelText =
                pt.label.length > (isHorizontal ? 15 : 12)
                  ? `${pt.label.slice(0, isHorizontal ? 14 : 11)}…`
                  : pt.label;

              let barShapes: React.ReactNode = null;

              if (hasGroups && pt.groups) {
                if (mode === 'stacked') {
                  let acc = 0;
                  barShapes = seriesKeys.map((sKey, sIdx) => {
                    const val = Math.max(0, pt.groups![sKey] || 0);
                    const startRatio = acc / scaleMax;
                    const lenRatio = val / scaleMax;
                    acc += val;
                    const color = CHART_PALETTE[sIdx % CHART_PALETTE.length];

                    if (isHorizontal) {
                      return (
                        <rect
                          key={sKey}
                          x={startRatio * plotW}
                          y={offset}
                          width={Math.max(0, lenRatio * plotW)}
                          height={bandSize}
                          fill={color}
                          rx={sIdx === seriesKeys.length - 1 ? 2 : 0}
                        />
                      );
                    }
                    const barH = Math.max(0, lenRatio * plotH);
                    const barY = plotH - (startRatio + lenRatio) * plotH;
                    return (
                      <rect
                        key={sKey}
                        x={offset}
                        y={barY}
                        width={bandSize}
                        height={barH}
                        fill={color}
                        rx={sIdx === seriesKeys.length - 1 ? 2 : 0}
                      />
                    );
                  });
                } else {
                  const subCount = Math.max(1, seriesKeys.length);
                  const subGap = 2;
                  const subWidth = Math.max(2, (bandSize - subGap * (subCount - 1)) / subCount);
                  barShapes = seriesKeys.map((sKey, sIdx) => {
                    const val = Math.max(0, pt.groups![sKey] || 0);
                    const ratio = val / scaleMax;
                    const color = CHART_PALETTE[sIdx % CHART_PALETTE.length];
                    if (isHorizontal) {
                      return (
                        <rect
                          key={sKey}
                          x={0}
                          y={offset + sIdx * (subWidth + subGap)}
                          width={Math.max(1, ratio * plotW)}
                          height={subWidth}
                          fill={color}
                          rx={2}
                        />
                      );
                    }
                    const barH = Math.max(1, ratio * plotH);
                    return (
                      <rect
                        key={sKey}
                        x={offset + sIdx * (subWidth + subGap)}
                        y={plotH - barH}
                        width={subWidth}
                        height={barH}
                        fill={color}
                        rx={2}
                      />
                    );
                  });
                }
              } else {
                const ratio = Math.max(0, pt.value) / scaleMax;
                const fill = isSelected ? '#1D4ED8' : CHART_PALETTE[0];
                if (isHorizontal) {
                  barShapes = (
                    <rect
                      x={0}
                      y={offset}
                      width={Math.max(2, ratio * plotW)}
                      height={bandSize}
                      fill={fill}
                      rx={3}
                    />
                  );
                } else {
                  const barH = Math.max(2, ratio * plotH);
                  barShapes = (
                    <rect
                      x={offset}
                      y={plotH - barH}
                      width={bandSize}
                      height={barH}
                      fill={fill}
                      rx={3}
                    />
                  );
                }
              }

              // Skip crowded X labels on dense vertical bars
              const showXLabel =
                isHorizontal ||
                points.length <= 10 ||
                idx % Math.ceil(points.length / 8) === 0;

              return (
                <g
                  key={pt.label}
                  className="cursor-pointer transition-opacity duration-150"
                  style={{ opacity: dimmed ? 0.38 : 1 }}
                  onMouseEnter={handleEnter}
                  onMouseMove={handleMove}
                  onMouseLeave={() => {
                    setHoveredIdx(null);
                    setTooltip(null);
                  }}
                  onClick={() => onSelectCategory?.(xKey, pt.label)}
                >
                  {/* Transparent hit zone */}
                  {isHorizontal ? (
                    <rect x={0} y={offset - 2} width={plotW} height={bandSize + 4} fill="transparent" />
                  ) : (
                    <rect x={offset - 2} y={0} width={bandSize + 4} height={plotH} fill="transparent" />
                  )}

                  {barShapes}

                  {isHorizontal ? (
                    <text
                      x={-10}
                      y={offset + bandSize / 2 + 4}
                      textAnchor="end"
                      className="fill-slate-700 dark:fill-slate-300 text-[11px]"
                    >
                      {labelText}
                    </text>
                  ) : (
                    showXLabel && (
                      <text
                        x={offset + bandSize / 2}
                        y={plotH + 18}
                        textAnchor="middle"
                        className="fill-slate-600 dark:fill-slate-400 text-[11px]"
                      >
                        {labelText}
                      </text>
                    )
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        <ChartTooltip tooltip={tooltip} containerWidth={width} />
      </div>
    </div>
  );
};
