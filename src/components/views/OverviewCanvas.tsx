import React, { useMemo, useState } from 'react';
import { ActiveFilter, ChartMapping, Dataset, DataRow } from '../../types/data';
import { formatCompact, formatNumber } from '../../utils/dataEngine';
import { BarChartView } from '../charts/BarChartView';
import { LineAreaChartView } from '../charts/LineAreaChartView';
import { DonutChartView } from '../charts/DonutChartView';
import { ScatterChartView } from '../charts/ScatterChartView';
import { HeatmapChartView } from '../charts/HeatmapChartView';
import { TreemapChartView } from '../charts/TreemapChartView';
import { HistogramChartView } from '../charts/HistogramChartView';
import { RadarChartView } from '../charts/RadarChartView';

interface OverviewCanvasProps {
  dataset: Dataset;
  filteredRows: DataRow[];
  mapping: ChartMapping;
  activeFilter: ActiveFilter | null;
  onSelectCategory: (column: string, value: string) => void;
  onChangeMapping: (patch: Partial<ChartMapping>) => void;
}

export const OverviewCanvas: React.FC<OverviewCanvasProps> = ({
  dataset,
  filteredRows,
  mapping,
  activeFilter,
  onSelectCategory,
  onChangeMapping,
}) => {
  const [trendMode, setTrendMode] = useState<'bar' | 'line' | 'area'>('bar');
  const [compMode, setCompMode] = useState<'donut' | 'hbar' | 'treemap'>('donut');
  const [distMode, setDistMode] = useState<'scatter' | 'histogram'>('scatter');
  const [matrixMode, setMatrixMode] = useState<'heatmap' | 'radar'>('heatmap');

  const numericCols = useMemo(
    () => dataset.columns.filter((c) => c.type === 'number'),
    [dataset.columns]
  );
  const dimCols = useMemo(
    () => dataset.columns.filter((c) => c.type !== 'number'),
    [dataset.columns]
  );

  const primaryCol = numericCols.find((c) => c.key === mapping.yKey) || numericCols[0];
  const secondaryCol =
    numericCols.find((c) => c.key === mapping.ySecondaryKey && c.key !== primaryCol?.key) ||
    numericCols[1] ||
    primaryCol;

  const primaryDim = dimCols.find((c) => c.key === mapping.xKey) || dimCols[0] || dataset.columns[0];
  const secondaryDim =
    dimCols.find((c) => c.key === mapping.groupKey && c.key !== primaryDim?.key) ||
    dimCols.find((c) => c.key !== primaryDim?.key) ||
    primaryDim;

  const kpiStats = useMemo(() => {
    const targetCol = primaryCol;
    if (!targetCol) {
      return [
        { label: 'Records', value: String(filteredRows.length), detail: `${dataset.columns.length} columns` },
        { label: 'Dimensions', value: String(dimCols.length), detail: 'Categorical & date' },
        { label: 'Metrics', value: String(numericCols.length), detail: 'Numeric fields' },
        { label: 'Completeness', value: '100%', detail: 'Non-empty fields' },
      ];
    }

    const nums = filteredRows
      .map((r) => r[targetCol.key])
      .filter((v): v is number => typeof v === 'number');
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = nums.length > 0 ? sum / nums.length : 0;
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length === 0
        ? 0
        : sorted.length % 2 === 0
          ? (sorted[mid - 1] + sorted[mid]) / 2
          : sorted[mid];
    const min = sorted.length > 0 ? sorted[0] : 0;
    const max = sorted.length > 0 ? sorted[sorted.length - 1] : 0;

    return [
      {
        label: `Total ${targetCol.label}`,
        value: formatCompact(sum),
        detail: `${nums.length} of ${dataset.rows.length} rows`,
      },
      {
        label: `Mean ${targetCol.label}`,
        value: formatNumber(mean, 1),
        detail: `Median ${formatNumber(median, 1)}`,
      },
      {
        label: `Peak ${targetCol.label}`,
        value: formatCompact(max),
        detail: `Min ${formatCompact(min)}`,
      },
      {
        label: secondaryCol ? `Total ${secondaryCol.label}` : 'Active Dimensions',
        value: secondaryCol
          ? formatCompact(
              filteredRows.reduce(
                (acc, r) => acc + (typeof r[secondaryCol.key] === 'number' ? (r[secondaryCol.key] as number) : 0),
                0
              )
            )
          : String(dimCols.length),
        detail: secondaryCol ? `${secondaryCol.label} aggregate` : 'Filterable fields',
      },
    ];
  }, [primaryCol, secondaryCol, filteredRows, dataset.rows.length, dataset.columns.length, dimCols.length, numericCols.length]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiStats.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {kpi.label}
            </div>
            <div className="mt-1.5 font-mono tabular-nums text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {kpi.value}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {kpi.detail}
            </div>
          </div>
        ))}
      </div>

      {/* Primary Multi-View Visualization Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Panel 1: Trend & Breakdown */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {mapping.yKey || 'Metric'} by {mapping.xKey || 'Dimension'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any bar or point to cross-filter · {mapping.aggregation.toUpperCase()}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {numericCols.length > 1 && (
                <select
                  aria-label="Primary metric"
                  value={mapping.yKey}
                  onChange={(e) => onChangeMapping({ yKey: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {numericCols.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                {(['bar', 'line', 'area'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTrendMode(mode)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                      trendMode === mode
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {trendMode === 'bar' ? (
            <BarChartView
              rows={filteredRows}
              xKey={mapping.xKey}
              yKey={mapping.yKey}
              groupKey={mapping.groupKey}
              aggregation={mapping.aggregation}
              activeFilter={activeFilter}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          ) : (
            <LineAreaChartView
              rows={filteredRows}
              xKey={mapping.xKey}
              yKey={mapping.yKey}
              groupKey={mapping.groupKey}
              aggregation={mapping.aggregation}
              filled={trendMode === 'area'}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          )}
        </section>

        {/* Panel 2: Composition & Share */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                Share by {secondaryDim?.label || primaryDim?.label || 'Category'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Proportional breakdown · {mapping.yKey}
              </p>
            </div>

            <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {(
                [
                  { id: 'donut', label: 'Donut' },
                  { id: 'hbar', label: 'Ranked' },
                  { id: 'treemap', label: 'Treemap' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCompMode(item.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    compMode === item.id
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {compMode === 'donut' && (
            <DonutChartView
              rows={filteredRows}
              xKey={secondaryDim?.key || mapping.xKey}
              yKey={mapping.yKey}
              aggregation={mapping.aggregation}
              activeFilter={activeFilter}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          )}
          {compMode === 'hbar' && (
            <BarChartView
              rows={filteredRows}
              xKey={secondaryDim?.key || mapping.xKey}
              yKey={mapping.yKey}
              aggregation={mapping.aggregation}
              orientation="horizontal"
              activeFilter={activeFilter}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          )}
          {compMode === 'treemap' && (
            <TreemapChartView
              rows={filteredRows}
              xKey={secondaryDim?.key || mapping.xKey}
              yKey={mapping.yKey}
              aggregation={mapping.aggregation}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          )}
        </section>

        {/* Panel 3: Correlation & Distribution */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {distMode === 'scatter'
                  ? `${primaryCol?.label || 'X'} vs. ${secondaryCol?.label || 'Y'}`
                  : `${primaryCol?.label || 'Metric'} Distribution`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {distMode === 'scatter'
                  ? 'Correlation with linear regression line'
                  : 'Frequency bins with mean & median markers'}
              </p>
            </div>

            <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setDistMode('scatter')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  distMode === 'scatter'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Scatter
              </button>
              <button
                type="button"
                onClick={() => setDistMode('histogram')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  distMode === 'histogram'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Histogram
              </button>
            </div>
          </div>

          {distMode === 'scatter' ? (
            <ScatterChartView
              rows={filteredRows}
              xKey={secondaryCol?.key || primaryCol?.key || ''}
              yKey={primaryCol?.key || ''}
              sizeKey={mapping.sizeKey}
              groupKey={secondaryDim?.key}
              labelKey={primaryDim?.key}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          ) : (
            <HistogramChartView
              rows={filteredRows}
              valueKey={primaryCol?.key || ''}
              binCount={mapping.bins || 10}
              heightClass="h-72"
            />
          )}
        </section>

        {/* Panel 4: Matrix Heatmap & Multi-Axis Radar */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {matrixMode === 'heatmap'
                  ? `${secondaryDim?.label || 'Row'} × ${primaryDim?.label || 'Column'} Intensity`
                  : `Multi-Metric Profile by ${secondaryDim?.label || primaryDim?.label || 'Category'}`}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {matrixMode === 'heatmap'
                  ? `Cross-dimensional density · ${mapping.yKey}`
                  : 'Normalized multi-axis comparison'}
              </p>
            </div>

            <div className="flex items-center rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMatrixMode('heatmap')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  matrixMode === 'heatmap'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Heatmap
              </button>
              <button
                type="button"
                onClick={() => setMatrixMode('radar')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  matrixMode === 'radar'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Radar
              </button>
            </div>
          </div>

          {matrixMode === 'heatmap' ? (
            <HeatmapChartView
              rows={filteredRows}
              rowKey={secondaryDim?.key || primaryDim?.key || ''}
              colKey={primaryDim?.key || ''}
              valueKey={mapping.yKey}
              aggregation={mapping.aggregation}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          ) : (
            <RadarChartView
              rows={filteredRows}
              categoryKey={secondaryDim?.key || primaryDim?.key || ''}
              numericColumns={numericCols}
              aggregation={mapping.aggregation}
              onSelectCategory={onSelectCategory}
              heightClass="h-72"
            />
          )}
        </section>
      </div>
    </div>
  );
};
