import React, { useMemo, useState } from 'react';
import { AggregationType, DataRow } from '../../types/data';
import {
  CHART_PALETTE,
  formatCompact,
  formatNumber,
  groupAndAggregate,
} from '../../utils/dataEngine';
import { ChartEmptyNotice, ChartTooltip, TooltipState, useContainerSize } from './ChartFrame';

interface TreemapRect {
  label: string;
  value: number;
  count: number;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

function layoutSliceAndDice(
  items: { label: string; value: number; count: number; color: string }[],
  x: number,
  y: number,
  w: number,
  h: number
): TreemapRect[] {
  if (items.length === 0 || w <= 0 || h <= 0) return [];
  if (items.length === 1) {
    return [{ ...items[0], x, y, w, h }];
  }

  const total = items.reduce((a, b) => a + b.value, 0);
  if (total <= 0) return [];

  // Split near half by value for balanced aspect ratios
  let running = 0;
  let splitIdx = 1;
  for (let i = 0; i < items.length - 1; i++) {
    running += items[i].value;
    splitIdx = i + 1;
    if (running >= total * 0.45) break;
  }

  const first = items.slice(0, splitIdx);
  const second = items.slice(splitIdx);
  const firstRatio = first.reduce((a, b) => a + b.value, 0) / total;

  if (w >= h) {
    const w1 = w * firstRatio;
    return [
      ...layoutSliceAndDice(first, x, y, w1, h),
      ...layoutSliceAndDice(second, x + w1, y, w - w1, h),
    ];
  } else {
    const h1 = h * firstRatio;
    return [
      ...layoutSliceAndDice(first, x, y, w, h1),
      ...layoutSliceAndDice(second, x, y + h1, w, h - h1),
    ];
  }
}

interface TreemapChartViewProps {
  rows: DataRow[];
  xKey: string;
  yKey: string;
  aggregation: AggregationType;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const TreemapChartView: React.FC<TreemapChartViewProps> = ({
  rows,
  xKey,
  yKey,
  aggregation,
  onSelectCategory,
  heightClass = 'h-80',
}) => {
  const { ref, width, height } = useContainerSize();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const rects = useMemo(() => {
    if (!xKey || !yKey || rows.length === 0) return [];
    const { points } = groupAndAggregate(rows, xKey, yKey, aggregation);
    const positive = points
      .filter((p) => p.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 16)
      .map((p, idx) => ({
        ...p,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
      }));
    return layoutSliceAndDice(positive, 0, 0, width, height);
  }, [rows, xKey, yKey, aggregation, width, height]);

  if (rects.length === 0) {
    return <ChartEmptyNotice message="No positive values available for treemap layout." />;
  }

  const total = rects.reduce((a, r) => a + r.value, 0);

  return (
    <div ref={ref} className={`relative w-full select-none ${heightClass}`}>
      <svg width={width} height={height}>
        {rects.map((r) => {
          const pad = 2;
          const rw = Math.max(0, r.w - pad * 2);
          const rh = Math.max(0, r.h - pad * 2);
          const showLabel = rw > 58 && rh > 34;
          const showValue = rw > 58 && rh > 52;
          const isHovered = hovered === r.label;
          return (
            <g
              key={r.label}
              className="cursor-pointer"
              onMouseEnter={(e) => {
                setHovered(r.label);
                const bounds = ref.current?.getBoundingClientRect();
                if (!bounds) return;
                setTooltip({
                  x: e.clientX - bounds.left,
                  y: e.clientY - bounds.top,
                  title: r.label,
                  subtitle: `${((r.value / total) * 100).toFixed(1)}% of total · ${r.count} records`,
                  items: [
                    {
                      label: `${yKey} (${aggregation})`,
                      value: formatNumber(r.value),
                      color: r.color,
                    },
                  ],
                });
              }}
              onMouseMove={(e) => {
                const bounds = ref.current?.getBoundingClientRect();
                if (!bounds) return;
                setTooltip((prev) =>
                  prev
                    ? { ...prev, x: e.clientX - bounds.left, y: e.clientY - bounds.top }
                    : null
                );
              }}
              onMouseLeave={() => {
                setHovered(null);
                setTooltip(null);
              }}
              onClick={() => onSelectCategory?.(xKey, r.label)}
            >
              <rect
                x={r.x + pad}
                y={r.y + pad}
                width={rw}
                height={rh}
                rx={4}
                fill={r.color}
                fillOpacity={hovered && !isHovered ? 0.45 : 0.88}
              />
              {showLabel && (
                <text
                  x={r.x + pad + 10}
                  y={r.y + pad + 20}
                  className="fill-white text-xs font-semibold pointer-events-none"
                >
                  {r.label.length > Math.floor(rw / 8)
                    ? `${r.label.slice(0, Math.floor(rw / 8) - 1)}…`
                    : r.label}
                </text>
              )}
              {showValue && (
                <text
                  x={r.x + pad + 10}
                  y={r.y + pad + 38}
                  className="fill-white/90 font-mono text-[11px] pointer-events-none"
                >
                  {formatCompact(r.value)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <ChartTooltip tooltip={tooltip} containerWidth={width} />
    </div>
  );
};
