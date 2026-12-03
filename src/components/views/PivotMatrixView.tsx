import React, { useMemo, useState } from 'react';
import { AggregationType, DataRow, Dataset } from '../../types/data';
import { aggregateValues, formatNumber } from '../../utils/dataEngine';

interface PivotMatrixViewProps {
  dataset: Dataset;
  filteredRows: DataRow[];
  onSelectCategory: (column: string, value: string) => void;
}

export const PivotMatrixView: React.FC<PivotMatrixViewProps> = ({
  dataset,
  filteredRows,
  onSelectCategory,
}) => {
  const dimCols = useMemo(
    () => dataset.columns.filter((c) => c.type !== 'number'),
    [dataset.columns]
  );
  const numCols = useMemo(
    () => dataset.columns.filter((c) => c.type === 'number'),
    [dataset.columns]
  );

  const [rowKey, setRowKey] = useState(dimCols[1]?.key || dimCols[0]?.key || dataset.columns[0]?.key || '');
  const [colKey, setColKey] = useState(dimCols[0]?.key || dataset.columns[1]?.key || dataset.columns[0]?.key || '');
  const [valKey, setValKey] = useState(numCols[0]?.key || dataset.columns[0]?.key || '');
  const [agg, setAgg] = useState<AggregationType>('sum');

  const safeRowKey = dataset.columns.some((c) => c.key === rowKey)
    ? rowKey
    : dimCols[0]?.key || dataset.columns[0]?.key || '';
  const safeColKey = dataset.columns.some((c) => c.key === colKey)
    ? colKey
    : dimCols[1]?.key || dimCols[0]?.key || dataset.columns[0]?.key || '';
  const safeValKey = dataset.columns.some((c) => c.key === valKey)
    ? valKey
    : numCols[0]?.key || dataset.columns[0]?.key || '';

  const pivot = useMemo(() => {
    const rSet = new Set<string>();
    const cSet = new Set<string>();
    const buckets = new Map<string, number[]>();
    const rowBuckets = new Map<string, number[]>();
    const colBuckets = new Map<string, number[]>();
    const allVals: number[] = [];

    for (const row of filteredRows) {
      const r = row[safeRowKey] ? String(row[safeRowKey]) : '(Blank)';
      const c = row[safeColKey] ? String(row[safeColKey]) : '(Blank)';
      rSet.add(r);
      cSet.add(c);

      const v = typeof row[safeValKey] === 'number' ? (row[safeValKey] as number) : null;
      const pushVal = v !== null ? v : agg === 'count' ? 1 : null;

      if (pushVal !== null) {
        const key = `${r}|||${c}`;
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key)!.push(pushVal);

        if (!rowBuckets.has(r)) rowBuckets.set(r, []);
        rowBuckets.get(r)!.push(pushVal);

        if (!colBuckets.has(c)) colBuckets.set(c, []);
        colBuckets.get(c)!.push(pushVal);

        allVals.push(pushVal);
      }
    }

    const rowsArr = Array.from(rSet);
    const colsArr = Array.from(cSet);
    let min = Infinity;
    let max = -Infinity;

    const grid = new Map<string, number>();
    for (const r of rowsArr) {
      for (const c of colsArr) {
        const list = buckets.get(`${r}|||${c}`);
        if (list && list.length > 0) {
          const val = agg === 'count' ? list.length : aggregateValues(list, agg);
          grid.set(`${r}|||${c}`, val);
          min = Math.min(min, val);
          max = Math.max(max, val);
        }
      }
    }

    return {
      rowsArr,
      colsArr,
      grid,
      rowBuckets,
      colBuckets,
      grandTotal: allVals.length > 0 ? (agg === 'count' ? allVals.length : aggregateValues(allVals, agg)) : 0,
      min: min === Infinity ? 0 : min,
      max: max === -Infinity ? 1 : max,
    };
  }, [filteredRows, safeRowKey, safeColKey, safeValKey, agg]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">Rows</span>
          <select
            value={safeRowKey}
            onChange={(e) => setRowKey(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {dataset.columns.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">Columns</span>
          <select
            value={safeColKey}
            onChange={(e) => setColKey(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {dataset.columns.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">Metric</span>
          <select
            value={safeValKey}
            onChange={(e) => setValKey(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {dataset.columns.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">Aggregation</span>
          <select
            value={agg}
            onChange={(e) => setAgg(e.target.value as AggregationType)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="sum">Sum</option>
            <option value="avg">Average</option>
            <option value="count">Count</option>
            <option value="min">Minimum</option>
            <option value="max">Maximum</option>
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
              <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-slate-300">
                {safeRowKey} \ {safeColKey}
              </th>
              {pivot.colsArr.map((col) => (
                <th
                  key={col}
                  className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCategory(safeColKey, col)}
                    className="hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    {col}
                  </button>
                </th>
              ))}
              <th className="border-l border-slate-200 px-4 py-3 text-right font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100 whitespace-nowrap">
                Total ({agg})
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pivot.rowsArr.map((r) => {
              const rVals = pivot.rowBuckets.get(r) || [];
              const rTotal =
                rVals.length > 0
                  ? agg === 'count'
                    ? rVals.length
                    : aggregateValues(rVals, agg)
                  : 0;

              return (
                <tr
                  key={r}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectCategory(safeRowKey, r)}
                      className="hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {r}
                    </button>
                  </td>
                  {pivot.colsArr.map((c) => {
                    const val = pivot.grid.get(`${r}|||${c}`);
                    const ratio =
                      val !== undefined && pivot.max !== pivot.min
                        ? (val - pivot.min) / (pivot.max - pivot.min)
                        : 0;
                    return (
                      <td
                        key={c}
                        className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap"
                        style={{
                          backgroundColor:
                            val !== undefined
                              ? `rgba(37, 99, 235, ${(0.04 + ratio * 0.16).toFixed(2)})`
                              : undefined,
                        }}
                      >
                        {val !== undefined ? formatNumber(val, 1) : '—'}
                      </td>
                    );
                  })}
                  <td className="border-l border-slate-200 px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100 whitespace-nowrap">
                    {formatNumber(rTotal, 1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
              <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                Total ({agg})
              </td>
              {pivot.colsArr.map((c) => {
                const cVals = pivot.colBuckets.get(c) || [];
                const cTotal =
                  cVals.length > 0
                    ? agg === 'count'
                      ? cVals.length
                      : aggregateValues(cVals, agg)
                    : 0;
                return (
                  <td
                    key={c}
                    className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap"
                  >
                    {formatNumber(cTotal, 1)}
                  </td>
                );
              })}
              <td className="border-l border-slate-200 px-4 py-3 text-right font-mono tabular-nums font-bold text-blue-700 dark:border-slate-800 dark:text-blue-400 whitespace-nowrap">
                {formatNumber(pivot.grandTotal, 1)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
