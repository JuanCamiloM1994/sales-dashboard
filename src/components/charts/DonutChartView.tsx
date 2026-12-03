import React, { useMemo, useState } from 'react';
import { ActiveFilter, AggregationType, DataRow } from '../../types/data';
import {
  CHART_PALETTE,
  formatCompact,
  formatNumber,
  groupAndAggregate,
} from '../../utils/dataEngine';
import { ChartEmptyNotice, useContainerSize } from './ChartFrame';

interface DonutChartViewProps {
  rows: DataRow[];
  xKey: string;
  yKey: string;
  aggregation: AggregationType;
  activeFilter?: ActiveFilter | null;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const DonutChartView: React.FC<DonutChartViewProps> = ({
  rows,
  xKey,
  yKey,
  aggregation,
  activeFilter,
  onSelectCategory,
  heightClass = 'h-72',
}) => {
  const { ref, width, height } = useContainerSize();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const slices = useMemo(() => {
    if (!xKey || !yKey || rows.length === 0) return [];
    const { points } = groupAndAggregate(rows, xKey, yKey, aggregation);
    const positive = points
      .filter((p) => p.value > 0)
      .sort((a, b) => b.value - a.value);

    if (positive.length <= 7) return positive;
    const head = positive.slice(0, 6);
    const tail = positive.slice(6);
    const otherVal = tail.reduce((acc, p) => acc + p.value, 0);
    const otherCount = tail.reduce((acc, p) => acc + p.count, 0);
    return [...head, { label: 'Other', value: otherVal, count: otherCount }];
  }, [rows, xKey, yKey, aggregation]);

  if (!xKey || !yKey || slices.length === 0) {
    return <ChartEmptyNotice message="No positive category totals available for composition." />;
  }

  const total = slices.reduce((acc, s) => acc + s.value, 0);
  const svgSize = Math.min(width * 0.52, height, 260);
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const outerR = Math.max(36, svgSize / 2 - 14);
  const innerR = outerR * 0.6;

  let currentAngle = -Math.PI / 2;
  const arcs = slices.map((slice, idx) => {
    const share = slice.value / total;
    const sweep = share * Math.PI * 2;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;

    const rOuter = hoveredIdx === idx ? outerR + 5 : outerR;
    const x1 = cx + rOuter * Math.cos(startAngle);
    const y1 = cy + rOuter * Math.sin(startAngle);
    const x2 = cx + rOuter * Math.cos(endAngle);
    const y2 = cy + rOuter * Math.sin(endAngle);
    const x3 = cx + innerR * Math.cos(endAngle);
    const y3 = cy + innerR * Math.sin(endAngle);
    const x4 = cx + innerR * Math.cos(startAngle);
    const y4 = cy + innerR * Math.sin(startAngle);
    const largeArc = sweep > Math.PI ? 1 : 0;

    // Handle full 100% single slice cleanly
    const path =
      slices.length === 1
        ? `M ${cx} ${cy - rOuter} A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${cy - rOuter} L ${cx - 0.01} ${cy - innerR} A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR} Z`
        : `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4} Z`;

    return {
      ...slice,
      share,
      path,
      color: CHART_PALETTE[idx % CHART_PALETTE.length],
    };
  });

  const activeSlice = hoveredIdx !== null ? arcs[hoveredIdx] : null;

  return (
    <div ref={ref} className={`flex flex-col sm:flex-row items-center gap-4 ${heightClass}`}>
      <div className="relative flex items-center justify-center shrink-0">
        <svg width={svgSize} height={svgSize}>
          {arcs.map((arc, idx) => {
            const isFilteredOut =
              activeFilter?.column === xKey && activeFilter.value !== arc.label;
            const dimmed =
              isFilteredOut || (hoveredIdx !== null && hoveredIdx !== idx);
            return (
              <path
                key={arc.label}
                d={arc.path}
                fill={arc.color}
                className="cursor-pointer transition-opacity duration-150 stroke-white dark:stroke-slate-900"
                strokeWidth={2}
                style={{ opacity: dimmed ? 0.35 : 1 }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => {
                  if (arc.label !== 'Other') {
                    onSelectCategory?.(xKey, arc.label);
                  }
                }}
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[100px]">
            {activeSlice ? activeSlice.label : 'Total'}
          </span>
          <span className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100">
            {activeSlice ? formatCompact(activeSlice.value) : formatCompact(total)}
          </span>
          {activeSlice && (
            <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              {(activeSlice.share * 100).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      <div className="w-full flex-1 space-y-1.5 overflow-y-auto max-h-full pr-1">
        {arcs.map((arc, idx) => {
          const isSelected =
            activeFilter?.column === xKey && activeFilter.value === arc.label;
          return (
            <button
              key={arc.label}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => {
                if (arc.label !== 'Other') {
                  onSelectCategory?.(xKey, arc.label);
                }
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                isSelected
                  ? 'bg-blue-50 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: arc.color }}
                />
                <span className="truncate">{arc.label}</span>
              </span>
              <span className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                <span className="text-slate-900 dark:text-slate-100 font-medium">
                  {formatNumber(arc.value, 1)}
                </span>
                <span className="w-11 text-right text-slate-500 dark:text-slate-400">
                  {(arc.share * 100).toFixed(1)}%
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
