import React, { useMemo, useState } from 'react';
import {
  ActiveFilter,
  AggregationType,
  ChartKind,
  ChartMapping,
  DataRow,
  Dataset,
} from '../../types/data';
import { BarChartView } from '../charts/BarChartView';
import { LineAreaChartView } from '../charts/LineAreaChartView';
import { DonutChartView } from '../charts/DonutChartView';
import { ScatterChartView } from '../charts/ScatterChartView';
import { HeatmapChartView } from '../charts/HeatmapChartView';
import { TreemapChartView } from '../charts/TreemapChartView';
import { RadarChartView } from '../charts/RadarChartView';
import { HistogramChartView } from '../charts/HistogramChartView';

interface ChartStudioViewProps {
  dataset: Dataset;
  filteredRows: DataRow[];
  mapping: ChartMapping;
  activeFilter: ActiveFilter | null;
  onSelectCategory: (column: string, value: string) => void;
  onChangeMapping: (patch: Partial<ChartMapping>) => void;
}

const CHART_TYPES: { id: ChartKind; label: string }[] = [
  { id: 'bar', label: 'Bar' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'donut', label: 'Donut' },
  { id: 'scatter', label: 'Scatter' },
  { id: 'heatmap', label: 'Heatmap' },
  { id: 'treemap', label: 'Treemap' },
  { id: 'radar', label: 'Radar' },
  { id: 'histogram', label: 'Histogram' },
];

export const ChartStudioView: React.FC<ChartStudioViewProps> = ({
  dataset,
  filteredRows,
  mapping,
  activeFilter,
  onSelectCategory,
  onChangeMapping,
}) => {
  const [chartKind, setChartKind] = useState<ChartKind>('bar');
  const [showTrendline, setShowTrendline] = useState(true);

  const numericCols = useMemo(
    () => dataset.columns.filter((c) => c.type === 'number'),
    [dataset.columns]
  );
  const allCols = dataset.columns;

  return (
    <div className="space-y-5">
      {/* Chart Type Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {CHART_TYPES.map((ct) => (
            <button
              key={ct.id}
              type="button"
              onClick={() => setChartKind(ct.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                chartKind === ct.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {ct.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums px-2">
          {filteredRows.length} active record{filteredRows.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Interactive Field Mapping Controls */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
        {chartKind !== 'histogram' && chartKind !== 'radar' && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {chartKind === 'scatter'
                ? 'X Numeric Axis'
                : chartKind === 'heatmap'
                  ? 'Row Dimension'
                  : 'X Dimension'}
            </span>
            <select
              value={chartKind === 'scatter' ? mapping.ySecondaryKey || mapping.yKey : mapping.xKey}
              onChange={(e) =>
                onChangeMapping(
                  chartKind === 'scatter' ? { ySecondaryKey: e.target.value } : { xKey: e.target.value }
                )
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {(chartKind === 'scatter' ? numericCols : allCols).map((col) => (
                <option key={col.key} value={col.key}>
                  {col.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {chartKind !== 'radar' && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {chartKind === 'scatter'
                ? 'Y Numeric Axis'
                : chartKind === 'histogram'
                  ? 'Metric to Bin'
                  : 'Value Metric'}
            </span>
            <select
              value={mapping.yKey}
              onChange={(e) => onChangeMapping({ yKey: e.target.value })}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {(numericCols.length > 0 ? numericCols : allCols).map((col) => (
                <option key={col.key} value={col.key}>
                  {col.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {(chartKind === 'bar' ||
          chartKind === 'line' ||
          chartKind === 'area' ||
          chartKind === 'scatter' ||
          chartKind === 'heatmap' ||
          chartKind === 'radar') && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {chartKind === 'heatmap'
                ? 'Column Dimension'
                : chartKind === 'radar'
                  ? 'Compare Categories'
                  : 'Group / Color By'}
            </span>
            <select
              value={mapping.groupKey || ''}
              onChange={(e) => onChangeMapping({ groupKey: e.target.value })}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {chartKind !== 'heatmap' && chartKind !== 'radar' && (
                <option value="">None (Single Series)</option>
              )}
              {allCols.map((col) => (
                <option key={col.key} value={col.key}>
                  {col.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {chartKind !== 'scatter' && chartKind !== 'histogram' && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">Aggregation</span>
            <select
              value={mapping.aggregation}
              onChange={(e) =>
                onChangeMapping({ aggregation: e.target.value as AggregationType })
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="sum">Sum</option>
              <option value="avg">Average</option>
              <option value="count">Record Count</option>
              <option value="min">Minimum</option>
              <option value="max">Maximum</option>
            </select>
          </label>
        )}

        {chartKind === 'bar' && (
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeMapping({
                  barOrientation:
                    mapping.barOrientation === 'horizontal' ? 'vertical' : 'horizontal',
                })
              }
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              {mapping.barOrientation === 'horizontal' ? 'Horizontal' : 'Vertical'}
            </button>
            {mapping.groupKey && (
              <button
                type="button"
                onClick={() =>
                  onChangeMapping({
                    barMode: mapping.barMode === 'stacked' ? 'grouped' : 'stacked',
                  })
                }
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                {mapping.barMode === 'stacked' ? 'Stacked' : 'Grouped'}
              </button>
            )}
          </div>
        )}

        {chartKind === 'scatter' && (
          <>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                Bubble Size Metric
              </span>
              <select
                value={mapping.sizeKey || ''}
                onChange={(e) => onChangeMapping({ sizeKey: e.target.value })}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Fixed Point Size</option>
                {numericCols.map((col) => (
                  <option key={col.key} value={col.key}>
                    {col.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setShowTrendline((s) => !s)}
                className={`w-full rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  showTrendline
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {showTrendline ? 'Trendline: On' : 'Trendline: Off'}
              </button>
            </div>
          </>
        )}

        {chartKind === 'histogram' && (
          <label className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Bin Count ({mapping.bins || 10})
            </span>
            <input
              type="range"
              min={4}
              max={20}
              value={mapping.bins || 10}
              onChange={(e) => onChangeMapping({ bins: Number(e.target.value) })}
              className="mt-2 accent-blue-600"
            />
          </label>
        )}
      </div>

      {/* Main Studio Chart Canvas */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        {chartKind === 'bar' && (
          <BarChartView
            rows={filteredRows}
            xKey={mapping.xKey}
            yKey={mapping.yKey}
            groupKey={mapping.groupKey}
            aggregation={mapping.aggregation}
            orientation={mapping.barOrientation}
            mode={mapping.barMode}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {(chartKind === 'line' || chartKind === 'area') && (
          <LineAreaChartView
            rows={filteredRows}
            xKey={mapping.xKey}
            yKey={mapping.yKey}
            groupKey={mapping.groupKey}
            aggregation={mapping.aggregation}
            filled={chartKind === 'area'}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {chartKind === 'donut' && (
          <DonutChartView
            rows={filteredRows}
            xKey={mapping.xKey}
            yKey={mapping.yKey}
            aggregation={mapping.aggregation}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {chartKind === 'scatter' && (
          <ScatterChartView
            rows={filteredRows}
            xKey={mapping.ySecondaryKey || mapping.yKey}
            yKey={mapping.yKey}
            sizeKey={mapping.sizeKey}
            groupKey={mapping.groupKey}
            labelKey={mapping.xKey}
            showTrendline={showTrendline}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {chartKind === 'heatmap' && (
          <HeatmapChartView
            rows={filteredRows}
            rowKey={mapping.xKey}
            colKey={mapping.groupKey || mapping.xKey}
            valueKey={mapping.yKey}
            aggregation={mapping.aggregation}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {chartKind === 'treemap' && (
          <TreemapChartView
            rows={filteredRows}
            xKey={mapping.xKey}
            yKey={mapping.yKey}
            aggregation={mapping.aggregation}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {chartKind === 'radar' && (
          <RadarChartView
            rows={filteredRows}
            categoryKey={mapping.groupKey || mapping.xKey}
            numericColumns={numericCols}
            aggregation={mapping.aggregation}
            onSelectCategory={onSelectCategory}
            heightClass="h-[420px]"
          />
        )}
        {chartKind === 'histogram' && (
          <HistogramChartView
            rows={filteredRows}
            valueKey={mapping.yKey}
            binCount={mapping.bins || 10}
            heightClass="h-[420px]"
          />
        )}
      </div>
    </div>
  );
};
