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

interface HistogramChartViewProps {
  rows: DataRow[];
  valueKey: string;
  binCount?: number;
  heightClass?: string;
}

export const HistogramChartView: React.FC<HistogramChartViewProps> = ({
  rows,
  valueKey,
  binCount = 10,
  heightClass = 'h-72',
}) => {
  const { ref, width, height } = useContainerSize();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { bins, mean, median, maxFreq } = useMemo(() => {
    const nums = rows
      .map((r) => r[valueKey])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      .sort((a, b) => a - b);

    if (nums.length === 0) {
      return { bins: [], mean: 0, median: 0, maxFreq: 0 };
    }

    const min = nums[0];
    const max = nums[nums.length - 1];
    const safeSpan = max === min ? 1 : max - min;
    const count = Math.max(4, Math.min(20, binCount));
    const step = safeSpan / count;

    const buckets = Array.from({ length: count }, (_, i) => ({
      start: min + i * step,
      end: min + (i + 1) * step,
      freq: 0,
    }));

    for (const v of nums) {
      const idx = Math.min(count - 1, Math.floor((v - min) / step));
      buckets[idx].freq++;
    }

    const m = nums.reduce((a, b) => a + b, 0) / nums.length;
    const mid = Math.floor(nums.length / 2);
    const med = nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
    const mf = Math.max(...buckets.map((b) => b.freq), 1);

    return { bins: buckets, mean: m, median: med, maxFreq: mf };
  }, [rows, valueKey, binCount]);

  if (!valueKey || bins.length === 0) {
    return <ChartEmptyNotice message="Select a numeric metric to view distribution." />;
  }

  const ticks = niceTicks(0, maxFreq, 5);
  const scaleMax = ticks[ticks.length - 1] || maxFreq;
  const margin = { top: 20, right: 16, bottom: 38, left: 44 };
  const plotW = Math.max(80, width - margin.left - margin.right);
  const plotH = Math.max(80, height - margin.top - margin.bottom);

  const minBound = bins[0].start;
  const maxBound = bins[bins.length - 1].end;
  const span = Math.max(1e-9, maxBound - minBound);
  const mapX = (val: number) => ((val - minBound) / span) * plotW;

  const barStep = plotW / bins.length;
  const barW = Math.max(4, barStep - 4);

  return (
    <div ref={ref} className={`relative w-full select-none ${heightClass}`}>
      <svg width={width} height={height} className="overflow-visible">
        <g transform={`translate(${margin.left},${margin.top})`}>
          {ticks.map((t) => {
            const y = plotH - (t / scaleMax) * plotH;
            return (
              <g key={t}>
                <line
                  x1={0}
                  y1={y}
                  x2={plotW}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray={t === 0 ? undefined : '2 3'}
                />
                <text
                  x={-8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-slate-400 font-mono text-[11px]"
                >
                  {t}
                </text>
              </g>
            );
          })}

          {bins.map((b, idx) => {
            const barH = (b.freq / scaleMax) * plotH;
            const x = idx * barStep + 2;
            const y = plotH - barH;
            const dimmed = hoveredIdx !== null && hoveredIdx !== idx;
            return (
              <g
                key={idx}
                style={{ opacity: dimmed ? 0.4 : 1 }}
                className="transition-opacity duration-150"
                onMouseEnter={(e) => {
                  setHoveredIdx(idx);
                  const rect = ref.current?.getBoundingClientRect();
                  if (!rect) return;
                  setTooltip({
                    x: e.clientX - rect.left,
                    y: e.clientY - rect.top,
                    title: `${formatCompact(b.start)} – ${formatCompact(b.end)}`,
                    subtitle: `${valueKey} range`,
                    items: [
                      {
                        label: 'Records',
                        value: String(b.freq),
                        color: CHART_PALETTE[0],
                      },
                    ],
                  });
                }}
                onMouseLeave={() => {
                  setHoveredIdx(null);
                  setTooltip(null);
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(1, barH)}
                  fill={CHART_PALETTE[0]}
                  rx={2}
                />
                {(idx === 0 || idx === bins.length - 1 || idx % Math.ceil(bins.length / 5) === 0) && (
                  <text
                    x={x + barW / 2}
                    y={plotH + 18}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                  >
                    {formatCompact(b.start)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Mean reference line */}
          <line
            x1={mapX(mean)}
            y1={0}
            x2={mapX(mean)}
            y2={plotH}
            stroke="#D97706"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text
            x={mapX(mean)}
            y={-5}
            textAnchor="middle"
            className="fill-amber-600 dark:fill-amber-400 font-mono text-[10px] font-medium"
          >
            Mean {formatNumber(mean, 1)}
          </text>

          {/* Median reference line */}
          <line
            x1={mapX(median)}
            y1={0}
            x2={mapX(median)}
            y2={plotH}
            stroke="#0D9488"
            strokeWidth={1.5}
            strokeDasharray="2 2"
          />
        </g>
      </svg>

      <ChartTooltip tooltip={tooltip} containerWidth={width} />
    </div>
  );
};
