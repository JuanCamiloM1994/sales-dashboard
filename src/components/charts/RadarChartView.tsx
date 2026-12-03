import React, { useMemo, useState } from 'react';
import { AggregationType, DataColumn, DataRow } from '../../types/data';
import { CHART_PALETTE, aggregateValues, formatNumber } from '../../utils/dataEngine';
import { ChartEmptyNotice, useContainerSize } from './ChartFrame';

interface RadarChartViewProps {
  rows: DataRow[];
  categoryKey: string;
  numericColumns: DataColumn[];
  aggregation: AggregationType;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const RadarChartView: React.FC<RadarChartViewProps> = ({
  rows,
  categoryKey,
  numericColumns,
  aggregation,
  onSelectCategory,
  heightClass = 'h-80',
}) => {
  const { ref, width, height } = useContainerSize();
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);

  const metrics = numericColumns.slice(0, 6);

  const { categories, axisMaxes, seriesData } = useMemo(() => {
    if (!categoryKey || metrics.length < 3 || rows.length === 0) {
      return { categories: [], axisMaxes: [], seriesData: [] };
    }
    const catMap = new Map<string, DataRow[]>();
    for (const r of rows) {
      const k = r[categoryKey] ? String(r[categoryKey]) : '(Blank)';
      if (!catMap.has(k)) catMap.set(k, []);
      catMap.get(k)!.push(r);
    }

    const topCats = Array.from(catMap.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 5);

    const rawSeries = topCats.map(([cat, catRows], idx) => {
      const values = metrics.map((m) => {
        const nums = catRows
          .map((r) => r[m.key])
          .filter((v): v is number => typeof v === 'number');
        return aggregateValues(nums, aggregation);
      });
      return {
        category: cat,
        color: CHART_PALETTE[idx % CHART_PALETTE.length],
        values,
      };
    });

    const maxes = metrics.map((_, mIdx) => {
      const m = Math.max(...rawSeries.map((s) => Math.abs(s.values[mIdx] || 0)), 1);
      return m;
    });

    return {
      categories: topCats.map(([c]) => c),
      axisMaxes: maxes,
      seriesData: rawSeries,
    };
  }, [rows, categoryKey, metrics, aggregation]);

  if (metrics.length < 3 || categories.length === 0) {
    return (
      <ChartEmptyNotice message="Radar comparison requires at least 3 numeric columns." />
    );
  }

  const size = Math.min(width, height, 340);
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.max(48, size / 2 - 48);
  const rings = [0.25, 0.5, 0.75, 1];
  const angleStep = (Math.PI * 2) / metrics.length;

  const getCoord = (axisIdx: number, ratio: number) => {
    const angle = -Math.PI / 2 + axisIdx * angleStep;
    return {
      x: cx + radius * ratio * Math.cos(angle),
      y: cy + radius * ratio * Math.sin(angle),
    };
  };

  return (
    <div className="flex flex-col">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
        {seriesData.map((s) => (
          <button
            key={s.category}
            type="button"
            onMouseEnter={() => setHoveredCat(s.category)}
            onMouseLeave={() => setHoveredCat(null)}
            onClick={() => onSelectCategory?.(categoryKey, s.category)}
            className="flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <span
              className="h-2.5 w-2.5 rounded-xs shrink-0"
              style={{ backgroundColor: s.color }}
            />
            <span className="truncate max-w-[120px]">{s.category}</span>
          </button>
        ))}
      </div>

      <div ref={ref} className={`relative w-full select-none ${heightClass}`}>
        <svg width={width} height={height}>
          {/* Concentric rings */}
          {rings.map((ring) => {
            const pts = metrics
              .map((_, idx) => {
                const c = getCoord(idx, ring);
                return `${c.x.toFixed(1)},${c.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
            );
          })}

          {/* Axes & Labels */}
          {metrics.map((m, idx) => {
            const end = getCoord(idx, 1);
            const labelPos = getCoord(idx, 1.18);
            const anchor =
              Math.abs(labelPos.x - cx) < 12
                ? 'middle'
                : labelPos.x > cx
                  ? 'start'
                  : 'end';
            return (
              <g key={m.key}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y + 4}
                  textAnchor={anchor}
                  className="fill-slate-600 dark:fill-slate-300 text-[11px] font-medium"
                >
                  {m.label}
                </text>
              </g>
            );
          })}

          {/* Polygons */}
          {seriesData.map((s) => {
            const pts = s.values
              .map((val, idx) => {
                const ratio = Math.max(0.05, Math.abs(val) / axisMaxes[idx]);
                const c = getCoord(idx, ratio);
                return `${c.x.toFixed(1)},${c.y.toFixed(1)}`;
              })
              .join(' ');
            const dimmed = hoveredCat !== null && hoveredCat !== s.category;
            return (
              <g
                key={s.category}
                style={{ opacity: dimmed ? 0.18 : 1 }}
                className="cursor-pointer transition-opacity duration-150"
                onMouseEnter={() => setHoveredCat(s.category)}
                onMouseLeave={() => setHoveredCat(null)}
                onClick={() => onSelectCategory?.(categoryKey, s.category)}
              >
                <polygon
                  points={pts}
                  fill={s.color}
                  fillOpacity={0.14}
                  stroke={s.color}
                  strokeWidth={2}
                />
                <title>
                  {s.category}: {metrics.map((m, i) => `${m.label}=${formatNumber(s.values[i])}`).join(', ')}
                </title>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
