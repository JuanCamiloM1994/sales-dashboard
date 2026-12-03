export type ColumnType = 'number' | 'date' | 'category';

export interface DataColumn {
  key: string;
  label: string;
  type: ColumnType;
  uniqueCount: number;
  min?: number;
  max?: number;
  sum?: number;
  mean?: number;
  median?: number;
}

export type DataValue = string | number | null;
export type DataRow = Record<string, DataValue>;

export interface Dataset {
  id: string;
  name: string;
  description: string;
  isStarter?: boolean;
  updatedAt: string;
  columns: DataColumn[];
  rows: DataRow[];
}

export type AggregationType = 'sum' | 'avg' | 'count' | 'min' | 'max';

export type ChartKind =
  | 'bar'
  | 'line'
  | 'area'
  | 'donut'
  | 'scatter'
  | 'heatmap'
  | 'treemap'
  | 'radar'
  | 'histogram';

export interface ChartMapping {
  xKey: string;
  yKey: string;
  ySecondaryKey?: string;
  groupKey?: string;
  sizeKey?: string;
  aggregation: AggregationType;
  barOrientation?: 'vertical' | 'horizontal';
  barMode?: 'grouped' | 'stacked';
  bins?: number;
}

export interface ActiveFilter {
  column: string;
  value: string;
}

export type WorkspaceTab = 'overview' | 'studio' | 'pivot' | 'grid';
