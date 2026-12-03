import React, { useMemo, useState } from 'react';
import { AggregationType, DataRow } from '../../types/data';
import { aggregateValues, formatCompact, formatNumber } from '../../utils/dataEngine';
import { ChartEmptyNotice, ChartTooltip, TooltipState, useContainerSize } from './ChartFrame';

interface HeatmapChartViewProps {
  rows: DataRow[];
  rowKey: string;
  colKey: string;
  valueKey: string;
  aggregation: AggregationType;
  onSelectCategory?: (column: string, value: string) => void;
  heightClass?: string;
}

export const HeatmapChartView: React.FC<HeatmapChartViewProps> = ({
  rows,
  rowKey,
  colKey,
  valueKey,
  aggregation,
  onSelectCategory,
  heightClass = 'h-72',
}) => {
  const { ref, width } = useContainerSize();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const { rowLabels, colLabels, cellMap, minVal, maxVal } = useMemo(() => {
    const rSet = new Set<string>();
    const cSet = new Set<string>();
    const buckets = new Map<string, number[]>();

    for (const row of rows) {
      const r = row[rowKey] ? String(row[rowKey]) : '(Blank)';
      const c = row[colKey] ? String(row[colKey]) : '(Blank)';
      rSet.add(r);
      cSet.add(c);
      const key = `${r}|||${c}`;
      if (!buckets.has(key)) buckets.set(key, []);
      const v = typeof row[valueKey] === 'number' ? (row[valueKey] as number) : null;
      if (v !== null) buckets.get(key)!.push(v);
      else if (aggregation === 'count') buckets.get(key)!.push(1);
    }

    const rArr = Array.from(rSet).slice(0, 10);
    const cArr = Array.from(cSet).slice(0, 10);
    const cMap = new Map<string, { value: number; count: number }>();
    let min = Infinity;
    let max = -Infinity;

    for (const r of rArr) {
      for (const c of cArr) {
        const vals = buckets.get(`${r}|||${c}`) || [];
        const val = aggregation === 'count' ? vals.length : aggregateValues(vals, aggregation);
        if (vals.length > 0) {
          cMap.set(`${r}|||${c}`, { value: val, count: vals.length });
          min = Math.min(min, val);
          max = Math.max(max, val);
        }
      }
    }

    return {
      rowLabels: rArr,
      colLabels: cArr,
      cellMap: cMap,
      minVal: min === Infinity ? 0 : min,
      maxVal: max === -Infinity ? 1 : max,
    };
  }, [rows, rowKey, colKey, valueKey, aggregation]);

  if (!rowKey || !colKey || rowLabels.length === 0 || colLabels.length === 0) {
    return (
      <ChartEmptyNotice message="Select two dimensions and a metric to render heatmap." />
    );
  }

  const getIntensity = (val: number) => {
    if (maxVal === minVal) return 0.5;
    return Math.max(0.08, Math.min(1, (val - minVal) / (maxVal - minVal)));
  };

  return (
    <div ref={ref} className={`relative w-full overflow-auto ${heightClass}`}>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th className="py-1.5 pr-3 text-left font-medium text-slate-500 dark:text-slate-400">
              {rowKey} / {colKey}
            </th>
            {colLabels.map((c) => (
              <th
                key={c}
                className="px-1.5 py-1.5 text-center font-medium text-slate-700 dark:text-slate-300 truncate max-w-[90px]"
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(colKey, c)}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {c}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rowLabels.map((r) => (
            <tr key={r}>
              <td className="py-1.5 pr-3 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onSelectCategory?.(rowKey, r)}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {r}
                </button>
              </td>
              {colLabels.map((c) => {
                const cell = cellMap.get(`${r}|||${c}`);
                const intensity = cell ? getIntensity(cell.value) : 0;
                const isHigh = intensity > 0.55;
                return (
                  <td key={c} className="p-0.5">
                    <div
                      onMouseEnter={(e) => {
                        const rect = ref.current?.getBoundingClientRect();
                        if (!rect || !cell) return;
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          title: `${r} · ${c}`,
                          subtitle: `${cell.count} record${cell.count === 1 ? '' : 's'}`,
                          items: [
                            {
                              label: `${valueKey} (${aggregation})`,
                              value: formatNumber(cell.value),
                              color: '#2563EB',
                            },
                          ],
                        });
                      }}
                      onMouseLeave={() => setTooltip(null)}
                      onClick={() => onSelectCategory?.(rowKey, r)}
                      className="flex h-10 items-center justify-center rounded-sm font-mono tabular-nums text-[11px] font-medium cursor-pointer transition-transform duration-100 hover:scale-[1.02]"
                      style={{
                        backgroundColor: cell
                          ? `rgba(37, 99, 235, ${(0.12 + intensity * 0.78).toFixed(2)})`
                          : 'rgba(148, 163, 184, 0.08)',
                        color: cell
                          ? isHigh
                            ? '#FFFFFF'
                            : undefined
                          : '#94A3B8',
                      }}
                    >
                      {cell ? formatCompact(cell.value) : '—'}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ChartTooltip tooltip={tooltip} containerWidth={width} />
    </div>
  );
};
